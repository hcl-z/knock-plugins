import { Buffer } from 'buffer'
import { OffscreenCanvas } from 'nsh'
import {
  commandContext,
  copyImage,
  copyText,
  keymap,
  mount,
  readText,
  showToast,
  signal,
} from 'knock-sdk'
import { storage } from 'knock-sdk/storage'
import { Button, Image, Input, List, Text, View } from 'knock-sdk/ui'
import { encode } from 'uqr'

type Ecc = 'L' | 'M' | 'Q' | 'H'

type HistoryItem = {
  id: string
  text: string
  createdAt: number
}

const C = {
  text: '#1d1d1f',
  dim: '#6e6e73',
  faint: '#9a9aa0',
  hairline: '#e5e5ea',
  sidebar: '#f7f7f9',
  rowActive: '#e8f1ff',
  panel: '#f5f5f7',
  accent: '#3b82f6',
  err: '#dc2626',
}

const STORAGE_KEY = 'qrcode-history'
const MAX_HISTORY = 40
const SAVE_DELAY = 800

const context = commandContext<string>()
const ecc: Ecc = readEcc(context.preferences.ecc)
const initialText = typeof context.input === 'string' ? context.input : ''

const text = signal(initialText)
const image = signal('')
const error = signal('')
const history = signal<HistoryItem[]>([])
const selectedId = signal('')

let generation = 0
let saveTimer: ReturnType<typeof setTimeout> | null = null

function readEcc(value: unknown): Ecc {
  return value === 'L' || value === 'M' || value === 'Q' || value === 'H' ? value : 'M'
}

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function timeLabel(timestamp: number): string {
  const diff = Date.now() - timestamp
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`
  const date = new Date(timestamp)
  const month = date.getMonth() + 1
  const day = date.getDate()
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  return `${month}/${day} ${hour}:${minute}`
}

function errorText(e: unknown): string {
  const message = e instanceof Error ? e.message : String(e)
  if (/too long/i.test(message)) return `内容过长，超出容错级别 ${ecc} 的容量`
  return message || '无法生成二维码'
}

function normalizeHistory(list: unknown): HistoryItem[] {
  if (!Array.isArray(list)) return []
  const out: HistoryItem[] = []
  for (const value of list) {
    if (!value || typeof value !== 'object') continue
    const record = value as Record<string, unknown>
    if (typeof record.id !== 'string' || typeof record.text !== 'string' || typeof record.createdAt !== 'number') continue
    out.push({ id: record.id, text: record.text, createdAt: record.createdAt })
  }
  return out.sort((a, b) => b.createdAt - a.createdAt).slice(0, MAX_HISTORY)
}

async function loadHistory() {
  try {
    history.set(normalizeHistory(await storage.getItem<unknown>(STORAGE_KEY)))
  } catch {
    history.set([])
  }
}

async function writeHistory(next: HistoryItem[]) {
  const list = normalizeHistory(next)
  history.set(list)
  try {
    await storage.setItem(STORAGE_KEY, list)
  } catch {}
}

async function recordHistory(value: string) {
  const content = value.trim()
  if (!content) return
  const existing = history().find((item) => item.text === content)
  const entry: HistoryItem = { id: existing?.id ?? newId(), text: content, createdAt: Date.now() }
  await writeHistory([entry, ...history().filter((item) => item.text !== content)])
  selectedId.set(entry.id)
}

function scheduleSave(value: string) {
  if (saveTimer !== null) clearTimeout(saveTimer)
  saveTimer = null
  const content = value.trim()
  if (!content) return
  saveTimer = setTimeout(() => {
    saveTimer = null
    void recordHistory(content)
  }, SAVE_DELAY)
}

async function renderPng(matrix: { size: number; data: boolean[][] }): Promise<string> {
  const cell = Math.max(2, Math.floor(512 / matrix.size))
  const side = matrix.size * cell
  const canvas = new OffscreenCanvas(side, side)
  const cx = canvas.getContext('2d')
  cx.fillStyle = '#ffffff'
  cx.fillRect(0, 0, side, side)
  cx.fillStyle = '#000000'
  for (let row = 0; row < matrix.size; row += 1) {
    const line = matrix.data[row]
    for (let col = 0; col < matrix.size; col += 1) {
      if (line[col]) cx.fillRect(col * cell, row * cell, cell, cell)
    }
  }
  const blob = await canvas.convertToBlob({ type: 'image/png', scale: 1 })
  const bytes = new Uint8Array(await blob.arrayBuffer())
  return `data:image/png;base64,${Buffer.from(bytes).toString('base64')}`
}

async function buildImage(content: string): Promise<string> {
  const matrix = encode(content, { ecc, border: 4 })
  return renderPng(matrix)
}

async function updatePreview(value: string) {
  const seq = ++generation
  const content = value.trim()
  if (!content) {
    image.set('')
    error.set('')
    return
  }
  try {
    const dataUrl = await buildImage(content)
    if (seq !== generation) return
    image.set(dataUrl)
    error.set('')
    scheduleSave(content)
  } catch (e) {
    if (seq !== generation) return
    image.set('')
    error.set(errorText(e))
  }
}

function changeText(value: string) {
  text.set(value)
  selectedId.set('')
  void updatePreview(value)
}

async function copyQrImage() {
  const content = text().trim()
  if (!content) {
    void showToast({ title: '请先输入内容', tone: 'err' })
    return
  }
  try {
    const dataUrl = await buildImage(content)
    image.set(dataUrl)
    error.set('')
    if (saveTimer !== null) clearTimeout(saveTimer)
    saveTimer = null
    await recordHistory(content)
    await copyImage(dataUrl)
    void showToast('已复制二维码图片')
  } catch (e) {
    const message = errorText(e)
    error.set(message)
    image.set('')
    void showToast({ title: message, tone: 'err' })
  }
}

async function copyContent() {
  const content = text().trim()
  if (!content) {
    void showToast({ title: '请先输入内容', tone: 'err' })
    return
  }
  try {
    await copyText(content)
    void showToast('已复制文本')
  } catch {
    void showToast({ title: '复制失败', tone: 'err' })
  }
}

async function pasteFromClipboard() {
  try {
    const value = (await readText()).trim()
    if (!value) {
      void showToast({ title: '剪贴板里没有文本', tone: 'err' })
      return
    }
    changeText(value)
  } catch {
    void showToast({ title: '读取剪贴板失败', tone: 'err' })
  }
}

function selectHistory(item: HistoryItem) {
  text.set(item.text)
  selectedId.set(item.id)
  void updatePreview(item.text)
}

async function removeHistory(item: HistoryItem) {
  await writeHistory(history().filter((entry) => entry.id !== item.id))
  if (selectedId() === item.id) selectedId.set('')
}

async function clearHistory() {
  if (saveTimer !== null) clearTimeout(saveTimer)
  saveTimer = null
  await writeHistory([])
  selectedId.set('')
  void showToast('已清空历史记录')
}

function HistoryRow(item: () => HistoryItem, index: () => number) {
  return (
    <View
      onPress={() => selectHistory(item())}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 8,
        backgroundColor: selectedId() === item().id ? C.rowActive : 'transparent',
      }}
    >
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text style={{ fontSize: 13, color: C.text, numberOfLines: 1, textOverflow: 'ellipsis' }}>{item().text}</Text>
        <Text style={{ fontSize: 11, color: C.faint }}>{timeLabel(item().createdAt)}</Text>
      </View>
      <View
        onPress={() => void removeHistory(item())}
        style={{ paddingHorizontal: 6, paddingVertical: 4, borderRadius: 6 }}
      >
        <Text style={{ fontSize: 11, color: C.faint }}>删除</Text>
      </View>
    </View>
  )
}

function Qrcode() {
  keymap.bind('mod+enter', () => void copyQrImage(), { when: 'always' })

  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: '#ffffff' }}>
      <View
        style={{
          width: 280,
          backgroundColor: C.sidebar,
          borderRightWidth: 1,
          borderRightColor: C.hairline,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10 }}>
          <Text style={{ fontSize: 13, fontWeight: 600, color: C.text }}>历史记录</Text>
          <View style={{ flex: 1 }} />
          {history().length > 0 ? (
            <Text onPress={() => void clearHistory()} style={{ fontSize: 12, color: C.faint }}>
              清空
            </Text>
          ) : null}
        </View>
        <If
          when={history().length > 0}
          else={
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 20 }}>
              <Text style={{ fontSize: 13, color: C.dim }}>还没有历史记录</Text>
              <Text style={{ fontSize: 11, color: C.faint, textAlign: 'center' }}>
                输入的文本生成二维码后会自动保存在这里
              </Text>
            </View>
          }
        >
          <List
            each={history()}
            keyExtractor={(item: HistoryItem) => item.id}
            estimatedItemSize={54}
            style={{ flex: 1 }}
            contentStyle={{ paddingHorizontal: 8, paddingBottom: 10 }}
          >
            {(item, index) => HistoryRow(item as () => HistoryItem, index)}
          </List>
        </If>
      </View>

      <View style={{ flex: 1, padding: 18, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Input
            autoFocus
            value={text()}
            onChange={({ value }) => changeText(value)}
            onSubmit={() => void copyQrImage()}
            placeholder="输入文本或链接，回车复制二维码"
            style={{ flex: 1 }}
          />
          <Button variant="secondary" onPress={() => void pasteFromClipboard()}>
            粘贴
          </Button>
        </View>

        {error() ? <Text style={{ fontSize: 12, color: C.err }}>{error()}</Text> : null}

        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            backgroundColor: C.panel,
            borderRadius: 14,
          }}
        >
          <If
            when={image() !== ''}
            else={
              <View style={{ alignItems: 'center', gap: 6 }}>
                <Text style={{ fontSize: 14, color: C.dim }}>输入文本或链接后在这里预览二维码</Text>
                <Text style={{ fontSize: 11, color: C.faint }}>支持中英文，内容过长时会提示超出容量</Text>
              </View>
            }
          >
            <View
              style={{
                padding: 12,
                backgroundColor: '#ffffff',
                borderRadius: 16,
                borderWidth: 1,
                borderColor: C.hairline,
              }}
            >
              <Image src={image()} style={{ width: 320, height: 320 }} />
            </View>
            <Text style={{ fontSize: 11, color: C.faint }}>
              {`容错级别 ${ecc} · ${text().trim().length} 字符`}
            </Text>
          </If>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Button variant="primary" onPress={() => void copyQrImage()}>
            复制二维码图片
          </Button>
          <Button variant="secondary" onPress={() => void copyContent()}>
            复制文本
          </Button>
          <View style={{ flex: 1 }} />
          <Text style={{ fontSize: 11, color: C.faint }}>回车或 ⌘↩ 复制二维码</Text>
        </View>
      </View>
    </View>
  )
}

void loadHistory()
if (initialText.trim()) void updatePreview(initialText)
mount(Qrcode)

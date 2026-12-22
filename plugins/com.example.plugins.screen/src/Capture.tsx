import { Buffer } from 'buffer'
import { writeFile } from 'fs/promises'
import {
  copyImage,
  getAllDisplays,
  mount,
  pickSavePath,
  screenCapture,
  showToast,
  signal,
  type DisplayInfo,
} from 'knock-sdk'
import { Button, Image, Scroll, Select, Text, View, theme } from 'knock-sdk/ui'

const displays = signal<DisplayInfo[]>([])
const displayId = signal<number | null>(null)
const image = signal('')
const error = signal('')
const loading = signal(false)
const saved = signal('')

function errorMessage(value: unknown): string {
  const record = typeof value === 'object' && value !== null ? (value as { message?: unknown; code?: unknown }) : null
  const message = record && typeof record.message === 'string' ? record.message : String(value)
  if (record && record.code === 'unsupported' && message.includes('屏幕录制')) {
    return `${message}（系统设置 → 隐私与安全性 → 屏幕录制）`
  }
  return message
}

async function capture() {
  if (loading()) return
  loading.set(true)
  error.set('')
  saved.set('')
  try {
    const id = displayId()
    const dataUrl = await screenCapture(id === null ? {} : { display: id })
    image.set(dataUrl)
  } catch (cause) {
    error.set(errorMessage(cause))
  } finally {
    loading.set(false)
  }
}

async function init() {
  try {
    const list = await getAllDisplays()
    displays.set(list)
    const primary = list.find((item) => item.primary) ?? list[0] ?? null
    if (primary) displayId.set(primary.id)
  } catch (cause) {
    error.set(errorMessage(cause))
    loading.set(false)
    return
  }
  await capture()
}

function stamp(): string {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
}

async function copy() {
  const data = image()
  if (!data) return
  try {
    await copyImage(data)
    showToast({ title: '已复制截图' })
  } catch (cause) {
    showToast({ title: `复制失败：${errorMessage(cause)}`, tone: 'err' })
  }
}

async function save() {
  const data = image()
  if (!data) return
  const match = /^data:([^;,]+);base64,(.*)$/.exec(data)
  if (!match) {
    showToast({ title: '截图数据格式不支持', tone: 'err' })
    return
  }
  try {
    const path = await pickSavePath({ defaultName: `screenshot-${stamp()}.png`, extensions: ['png'] })
    if (!path) return
    const bytes = new Uint8Array(Buffer.from(match[2], 'base64'))
    await writeFile(path, bytes)
    saved.set(path)
    showToast({ title: '已保存截图' })
  } catch (cause) {
    showToast({ title: `保存失败：${errorMessage(cause)}`, tone: 'err' })
  }
}

function displayItems() {
  return displays().map((item) => ({
    value: String(item.id),
    title: `${item.name || `显示器 ${item.id}`} · ${item.bounds.width}×${item.bounds.height}${item.primary ? '（主）' : ''}`,
  }))
}

function Capture() {
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10 }}>
        <Text style={{ fontSize: theme.fontSizes.lg, fontWeight: 700 }}>屏幕截图</Text>
        <View style={{ flex: 1 }} />
        {displays().length > 1 ? (
          <View style={{ width: 210 }}>
            <Select
              value={displayId() === null ? '' : String(displayId())}
              items={displayItems()}
              onChange={({ value }) => {
                if (!value) return
                displayId.set(Number(value))
                void capture()
              }}
            />
          </View>
        ) : null}
        <Button variant="secondary" size="sm" onPress={() => void capture()}>
          {loading() ? '截取中…' : '重新截图'}
        </Button>
        <Button variant="secondary" size="sm" onPress={() => void copy()}>
          复制
        </Button>
        <Button variant="primary" size="sm" onPress={() => void save()}>
          保存 PNG
        </Button>
      </View>
      <Scroll style={{ flex: 1, paddingHorizontal: 16, paddingBottom: 12 }}>
        {image() ? (
          <Image src={image()} style={{ width: '100%', height: 420, objectFit: 'contain', borderRadius: 10, backgroundColor: theme.colors.surface }} />
        ) : (
          <View style={{ height: 180, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: theme.colors.surface, padding: 16 }}>
            <Text style={{ color: theme.colors.dim, fontSize: theme.fontSizes.md }}>
              {loading() ? '正在截取屏幕…' : error() ? error() : '还没有截图'}
            </Text>
          </View>
        )}
      </Scroll>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingBottom: 10 }}>
        <Text style={{ color: error() ? theme.colors.err : theme.colors.faint, fontSize: theme.fontSizes.sm, flex: 1 }}>
          {error() || saved() || '截图在插件内预览；复制后可粘贴到任意应用'}
        </Text>
      </View>
    </View>
  )
}

void init()
mount(Capture)

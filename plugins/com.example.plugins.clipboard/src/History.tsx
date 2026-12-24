import { Storage } from 'nsh'
import { computed, mount, paste, signal, type ListRef } from 'knock-sdk'
import { Image, List, Scroll, Text, View, theme } from 'knock-sdk/ui'
import { CommonShortcuts, actions, filter, searchBar } from 'knock-sdk/view'
import { ICONS } from './icons'
import { HISTORY_KEY, loadHistory, saveHistory, sortHistory, type ClipItem } from './store'

type KindFilter = 'all' | 'text' | 'image'

const HAIRLINE = 'rgba(120, 120, 128, 0.16)'
const ROW_ACTIVE = 'rgba(120, 120, 128, 0.14)'
const ICON_BG = 'rgba(120, 120, 128, 0.10)'

const items = signal<ClipItem[]>([])
const query = signal('')
const kindFilter = signal<KindFilter>('all')
const selected = signal(0)
const loaded = signal(false)
let listRef: ListRef | null = null

const filtered = computed<ClipItem[]>(() => {
  const text = query().trim().toLowerCase()
  const kind = kindFilter()
  return items().filter((item) => {
    if (kind !== 'all' && item.kind !== kind) return false
    if (!text) return true
    if (item.kind === 'text') return (item.text ?? '').toLowerCase().includes(text)
    return '图片 图像 image screenshot'.includes(text)
  })
})

const current = computed<ClipItem | null>(() => {
  const list = filtered()
  if (list.length === 0) return null
  return list[Math.max(0, Math.min(selected(), list.length - 1))] ?? null
})

function clampSelection() {
  const list = filtered()
  if (list.length === 0) {
    selected.set(0)
    return
  }
  selected.set(Math.max(0, Math.min(selected(), list.length - 1)))
}

async function refresh() {
  items.set(sortHistory(await loadHistory()))
  loaded.set(true)
  clampSelection()
}

function previewOf(item: ClipItem): string {
  if (item.kind === 'image') return '图像'
  const text = (item.text ?? '').replace(/\s+/g, ' ').trim()
  return text || '（空文本）'
}

function wordCount(text: string): number {
  const trimmed = text.trim()
  if (!trimmed) return 0
  return trimmed.split(/\s+/).length
}

function formatCopyTime(timestamp: number): string {
  const date = new Date(timestamp)
  const now = new Date()
  const time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}:${String(date.getSeconds()).padStart(2, '0')}`
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  if (isToday) return `今天 ${time}`
  return `${date.getMonth() + 1}/${date.getDate()} ${time}`
}

function move(delta: number) {
  const list = filtered()
  if (list.length === 0) return
  const next = (Math.max(0, Math.min(selected(), list.length - 1)) + delta + list.length) % list.length
  selected.set(next)
  listRef?.scrollToIndex({ index: next, animated: true, viewPosition: 0.4 })
}

async function bumpItem(item: ClipItem): Promise<ClipItem> {
  const list = await loadHistory()
  const existing = list.find((entry) => entry.id === item.id)
  const updated: ClipItem = existing ? { ...existing, createdAt: Date.now() } : { ...item, createdAt: Date.now() }
  const next = await saveHistory([updated, ...list.filter((entry) => entry.id !== item.id)])
  items.set(next)
  return updated
}

async function pasteItem(item: ClipItem) {
  const updated = await bumpItem(item)
  if (updated.kind === 'image' && updated.image) await paste({ image: updated.image })
  else await paste({ text: updated.text ?? '' })
}

async function copyItem(item: ClipItem) {
  const updated = await bumpItem(item)
  if (updated.kind === 'image' && updated.image) await paste({ image: updated.image }, { closeLauncher: false })
  else await paste({ text: updated.text ?? '' }, { closeLauncher: false })
}

async function togglePin(item: ClipItem) {
  const list = await loadHistory()
  const next = await saveHistory(list.map((entry) => (entry.id === item.id ? { ...entry, pinned: !entry.pinned } : entry)))
  items.set(next)
  clampSelection()
}

async function removeItem(item: ClipItem) {
  const list = await loadHistory()
  const next = await saveHistory(list.filter((entry) => entry.id !== item.id))
  items.set(next)
  clampSelection()
}

async function clearAll() {
  const next = await saveHistory([])
  items.set(next)
  query.set('')
  selected.set(0)
}

function pasteCurrent() {
  const item = current()
  if (item) void pasteItem(item)
}

function copyCurrent() {
  const item = current()
  if (item) void copyItem(item)
}

function toggleCurrentPin() {
  const item = current()
  if (item) void togglePin(item)
}

function deleteCurrent() {
  const item = current()
  if (item) void removeItem(item)
}

function ClipCell(item: () => ClipItem, index: () => number) {
  return (
    <View
      onPress={() => {
        selected.set(index())
      }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        height: 40,
        paddingHorizontal: 10,
        borderRadius: 10,
        backgroundColor: selected() === index() ? ROW_ACTIVE : 'transparent',
      }}
    >
      <If
        when={item().kind === 'image'}
        else={
          <View
            style={{
              width: 24,
              height: 24,
              borderRadius: 6,
              backgroundColor: ICON_BG,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Image src={ICONS.type} style={{ width: 13, height: 13, tintColor: theme.colors.dim }} />
          </View>
        }
      >
        <View style={{ width: 24, height: 24, borderRadius: 6, overflow: 'hidden', backgroundColor: ICON_BG }}>
          <Image src={item().image ?? ''} style={{ width: 24, height: 24, objectFit: 'cover' }} />
        </View>
      </If>
      <Text style={{ flex: 1, fontSize: 13, color: theme.colors.text, numberOfLines: 1, textOverflow: 'ellipsis' }}>
        {previewOf(item())}
      </Text>
      <If when={Boolean(item().pinned)}>
        <Image src={ICONS.pin} style={{ width: 13, height: 13, tintColor: theme.colors.accent }} />
      </If>
    </View>
  )
}

function MetaRow(props: { label: string; value: () => string }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 8,
        borderTopWidth: 1,
        borderTopColor: HAIRLINE,
      }}
    >
      <Text style={{ fontSize: 13, color: theme.colors.dim }}>{props.label}</Text>
      <Text style={{ fontSize: 13, color: theme.colors.text }}>{props.value()}</Text>
    </View>
  )
}

function History() {
  searchBar.bind(() => ({
    placeholder: '输入以筛选条目...',
    onChange: (text) => {
      query.set(text)
      selected.set(0)
    },
    onKey: (key) => {
      if (key === 'up') move(-1)
      else if (key === 'down') move(1)
    },
  }))

  filter.bind(() => ({
    tooltip: '类型',
    value: kindFilter(),
    items: [
      { value: 'all', title: '所有类型', icon: 'lucide:list-filter' },
      { value: 'text', title: '文本', icon: 'lucide:type' },
      { value: 'image', title: '图像', icon: 'lucide:image' },
    ],
    onChange: (value) => {
      kindFilter.set(value as KindFilter)
      selected.set(0)
    },
  }))

  actions.bind(() => {
    const item = current()
    return [
      { title: '粘贴', icon: 'lucide:corner-down-left', disabled: !item, onAction: pasteCurrent },
      { title: '复制', icon: 'lucide:copy', shortcut: CommonShortcuts.Copy, disabled: !item, onAction: copyCurrent },
      {
        title: item?.pinned ? '取消固定' : '固定',
        icon: 'lucide:pin',
        shortcut: 'mod+p',
        disabled: !item,
        onAction: toggleCurrentPin,
      },
      {
        title: '删除条目',
        icon: 'lucide:trash-2',
        style: 'destructive',
        shortcut: CommonShortcuts.Remove,
        section: '危险',
        disabled: !item,
        onAction: deleteCurrent,
      },
      {
        title: '清空历史',
        icon: 'lucide:trash',
        style: 'destructive',
        section: '危险',
        disabled: items().length === 0,
        onAction: () => void clearAll(),
      },
    ]
  })

  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: 'transparent' }}>
      <View style={{ width: '38%', borderRightWidth: 1, borderRightColor: HAIRLINE }}>
        <If
          when={filtered().length > 0}
          else={
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16 }}>
              <Image src={ICONS.clipboardList} style={{ width: 28, height: 28, tintColor: theme.colors.faint }} />
              <Text style={{ fontSize: 13, color: theme.colors.dim }}>
                {items().length === 0 && loaded() ? '还没有剪贴板记录' : '没有匹配的记录'}
              </Text>
            </View>
          }
        >
          <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 4 }}>
            <Text style={{ fontSize: 12, fontWeight: 500, color: theme.colors.dim }}>最近</Text>
          </View>
          <List
            ref={(node) => {
              listRef = node
            }}
            each={filtered()}
            keyExtractor={(item) => item.id}
            estimatedItemSize={42}
            style={{ flex: 1 }}
            contentStyle={{ paddingHorizontal: 10, paddingTop: 2, paddingBottom: 62 }}
          >
            {(item, index) => ClipCell(item, index)}
          </List>
        </If>
      </View>

      <View style={{ flex: 1, minWidth: 0, paddingBottom: 62 }}>
        <If
          when={current() !== null}
          else={
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 13, color: theme.colors.faint }}>选择一条记录以预览</Text>
            </View>
          }
        >
          <View style={{ flex: 1, minHeight: 0, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 }}>
            <If
              when={current()?.kind === 'image'}
              else={
                <Scroll style={{ flex: 1 }}>
                  <Text selectable style={{ fontSize: 14, lineHeight: 22, color: theme.colors.text }}>
                    {current()?.text ?? ''}
                  </Text>
                </Scroll>
              }
            >
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <Image src={current()?.image ?? ''} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
              </View>
            </If>
          </View>

          <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
            <Text style={{ fontSize: 12, color: theme.colors.dim, fontWeight: 500, marginBottom: 6 }}>信息</Text>
            <MetaRow label="种类" value={() => (current()?.kind === 'image' ? '图像' : '文本')} />
            <If when={current()?.kind === 'text'}>
              <MetaRow label="字符" value={() => String((current()?.text ?? '').length)} />
              <MetaRow label="单词数" value={() => String(wordCount(current()?.text ?? ''))} />
            </If>
            <If when={Boolean(current()?.pinned)}>
              <MetaRow label="状态" value={() => '已固定'} />
            </If>
            <MetaRow label="拷贝时间" value={() => (current() ? formatCopyTime(current()!.createdAt) : '')} />
          </View>
        </If>
      </View>
    </View>
  )
}

void refresh()
Storage.on('change', (change) => {
  if (!change.key || change.key === HISTORY_KEY) void refresh()
})
mount(History)

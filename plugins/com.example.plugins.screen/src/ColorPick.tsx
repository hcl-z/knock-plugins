import { copyText, mount, screenColorPick, signal } from 'knock-sdk'
import { Button, Text, View, theme } from 'knock-sdk/ui'

const color = signal('')
const status = signal('')
const picking = signal(false)

function errorMessage(value: unknown): string {
  const record = typeof value === 'object' && value !== null ? (value as { message?: unknown }) : null
  return record && typeof record.message === 'string' ? record.message : String(value)
}

async function pick() {
  if (picking()) return
  picking.set(true)
  status.set('')
  try {
    const hex = await screenColorPick()
    if (hex === null) {
      status.set('已取消取色')
      return
    }
    color.set(hex)
    await copyText(hex)
    status.set(`已复制 ${hex}`)
  } catch (cause) {
    status.set(errorMessage(cause))
  } finally {
    picking.set(false)
  }
}

function ColorPick() {
  return (
    <View style={{ flex: 1, padding: 20, gap: 16, backgroundColor: theme.colors.background }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: theme.colors.hairline,
            backgroundColor: color() || theme.colors.surface,
          }}
        />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontSize: theme.fontSizes.xl, fontWeight: 700, fontFamily: 'Menlo' }}>{color() || '屏幕取色'}</Text>
          <Text style={{ color: theme.colors.dim, fontSize: theme.fontSizes.sm }}>
            {status() || '用系统吸管点击屏幕任意位置，颜色会自动复制'}
          </Text>
        </View>
        <Button variant="primary" onPress={() => void pick()}>
          {picking() ? '取色中…' : color() ? '再次取色' : '开始取色'}
        </Button>
      </View>
      {color() ? (
        <View
          style={{
            flex: 1,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: theme.colors.hairline,
            backgroundColor: color(),
            alignItems: 'center',
            justifyContent: 'flex-end',
            padding: 16,
          }}
        >
          <View style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: 'rgba(0,0,0,0.45)' }}>
            <Text style={{ color: '#ffffff', fontSize: theme.fontSizes.md, fontFamily: 'Menlo' }}>{color()}</Text>
          </View>
        </View>
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: theme.colors.surface }}>
          <Text style={{ color: theme.colors.faint, fontSize: theme.fontSizes.md }}>取色结果会显示在这里</Text>
        </View>
      )}
    </View>
  )
}

void pick()
mount(ColorPick)

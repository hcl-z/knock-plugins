import { copyText, ok, runNoView, screenColorPick } from 'knock-sdk'

void runNoView(async () => {
  const hex = await screenColorPick()
  if (hex === null) return ok('已取消取色')
  await copyText(hex)
  return ok(`已复制 ${hex}`)
})

import { commandContext, environment, hideWindow, ok, runNoView, runProcess, showWindow } from 'knock-sdk'

const context = commandContext()

function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms))
}

void runNoView(async () => {
  const windowMode = context.commandName === 'capture-window'
  const args = windowMode ? ['-i', '-w', '-c', '-x'] : ['-i', '-s', '-c', '-x']
  await hideWindow()
  await wait(60)
  let code: number | null | undefined = 0
  let stderr = ''
  try {
    const result = await runProcess('screencapture', args, { cwd: environment.homeDir, timeoutMs: 300_000 })
    code = result.code
    stderr = result.stderr
  } finally {
    await showWindow().catch(() => {})
  }
  if (code === 0) return ok(windowMode ? '已复制窗口截图' : '已复制截图')
  if (stderr.trim()) {
    if (/could not create image|not authori|permission/i.test(stderr)) {
      throw new Error('截图需要屏幕录制授权（系统设置 → 隐私与安全性 → 屏幕录制）')
    }
    throw new Error(stderr.trim())
  }
  return ok('已取消截图')
})

import { host } from 'nsh'

export type PluginErrorCode =
  | 'cancelled'
  | 'timeout'
  | 'invalid-arguments'
  | 'capability-denied'
  | 'not-found'
  | 'conflict'
  | 'invalid-output'
  | 'failed'

export type PluginError = {
  code: PluginErrorCode | (string & {})
  message: string
  pluginId?: string
  commandName?: string
  retryable?: boolean
}

export type PluginEffectToast = {
  text: string
  tone?: 'ok' | 'err'
}

export type PluginEffect = {
  close?: boolean
  closeLauncher?: boolean
  restoreFocus?: boolean
  paste?: boolean
  toast?: PluginEffectToast
}

export type PluginResult<T = unknown> =
  | { ok: true; value: T; effect?: PluginEffect }
  | { ok: false; error: PluginError }

export type TriggerFile = {
  path?: string
  name: string
  type?: string
  isDirectory?: boolean
}

export type TriggerPayload =
  | { type: 'text'; text: string }
  | { type: 'files'; files: TriggerFile[] }
  | { type: 'image'; image: { url?: string; path?: string; type?: string } }

export type PluginCommandContext = {
  pluginId: string
  commandName: string
  mode: string
  arguments: Record<string, string | boolean>
  preferences: Record<string, string | boolean>
  trigger: TriggerPayload | null
  background: boolean
}

export function commandContext(): PluginCommandContext {
  const params = host.params as Record<string, unknown>
  const record = (value: unknown): Record<string, string | boolean> =>
    typeof value === 'object' && value !== null ? (value as Record<string, string | boolean>) : {}
  return {
    pluginId: String(params.pluginId ?? ''),
    commandName: String(params.commandName ?? ''),
    mode: String(params.mode ?? 'view'),
    arguments: record(params.arguments),
    preferences: record(params.preferences),
    trigger: typeof params.trigger === 'object' && params.trigger !== null ? (params.trigger as TriggerPayload) : null,
    background: params.background === true,
  }
}

export async function report(result: PluginResult): Promise<void> {
  await host.call('result', result)
}

export async function runNoView(
  handler: (context: PluginCommandContext) => Promise<PluginResult> | PluginResult,
): Promise<void> {
  let result: PluginResult
  try {
    result = await handler(commandContext())
  } catch (error) {
    result = { ok: false, error: { code: 'failed', message: error instanceof Error ? error.message : String(error) } }
  }
  try {
    await report(result)
  } catch (error) {
    console.log(`report failed: ${String(error)}`)
  }
}

import { FORMATS } from './formats'
import type { ToastKind } from './theme'

export type { ToastKind } from './theme'

export type Item = {
  id: number
  name: string
  sourcePath: string | null
  bytes: Uint8Array
  mime: string
  size: number
  outputPath: string
  conflict: string
  compressed: number | null
  progress: number
  canceled: boolean
  replaced: boolean
  error: boolean
  msg: string
  previewFailed: boolean
  thumbUrl: string | null
}

export type Batch = {
  date: number
  outputDir: string
  convert: string | null
  started: boolean
  items: Item[]
}

export type NewEntry = { name: string; sourcePath: string | null; bytes: Uint8Array; size: number }
export type ConfirmAction = 'confirm' | 'cancel' | 'close'
export type ButtonKind = 'primary' | 'warning' | 'default'

export type DialogButton = { label: string; kind: ButtonKind; onPress: () => void }

export type DialogState = {
  title: string
  consent?: boolean
  message?: string
  lines?: string[]
  buttons: DialogButton[]
  close: () => void
}

export type ToastState = { kind: ToastKind; text: string; id: number }

export type DropEvent = {
  uris: string[]
  mimeTypes: string[]
  pagePosition?: { x: number; y: number }
  files: { file: File | null; name: string; type: string; size: number; status: 'read' | 'tooLarge' }[]
  links: string[]
}

export const COMMAND_FORMATS: Record<string, string | null> = {
  compress: null,
  'to-png': 'image/png',
  'to-jpeg': 'image/jpeg',
  'to-webp': 'image/webp',
  'to-avif': 'image/avif',
  'to-jxl': 'image/jxl',
}

export const CONVERT_OPTIONS: { label: string; value: string | null }[] = [
  { label: '原格式', value: null },
  ...FORMATS.map((format) => ({ label: format.label, value: format.mime })),
]

export const CONSENT_KEY = 'tinypng-upload-consent'
export const LARGE_BATCH = 20

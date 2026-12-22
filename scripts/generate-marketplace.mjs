import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { inflateRawSync } from 'node:zlib'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pluginsRoot = join(root, 'plugins')
const packagesRoot = join(root, 'packages')
const outputPath = join(root, 'marketplace.json')
const repo = process.env.GITHUB_REPOSITORY ?? 'hcl-z/knock-plugins'
const branch = process.env.MARKET_BRANCH ?? 'main'
const baseUrl = (process.env.MARKET_BASE_URL ?? `https://raw.githubusercontent.com/${repo}/${branch}/packages`).replace(
  /\/+$/,
  '',
)

const CAPABILITY_LABELS = {
  clipboard: '剪贴板',
  clipboardWatch: '剪贴板监控',
  picker: '文件选择器',
  storage: '插件存储',
  secureStorage: '安全存储',
  notifications: '系统通知',
  openUrl: '打开链接',
  network: '网络访问',
  fs: '文件访问',
  host: '系统调用',
  windows: '窗口',
  schedule: '后台调度',
  tools: 'AI 工具',
  resources: '资源提供',
  mcp: 'MCP 服务器',
  skills: 'Agent Skills',
  selection: '选中文本与前台窗口',
  apps: '应用列表',
  webview: '内嵌浏览器',
  process: '子进程',
  screen: '屏幕与输入',
}

function readZip(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let eocd = -1
  const stop = Math.max(0, bytes.byteLength - 22 - 65535)
  for (let offset = bytes.byteLength - 22; offset >= stop; offset -= 1) {
    if (view.getUint32(offset, true) === 0x06054b50) {
      eocd = offset
      break
    }
  }
  if (eocd < 0) throw new Error('不是有效的 zip 文件')
  const count = view.getUint16(eocd + 10, true)
  const directoryOffset = view.getUint32(eocd + 16, true)
  const decoder = new TextDecoder()
  const files = []
  let offset = directoryOffset
  for (let index = 0; index < count; index += 1) {
    if (view.getUint32(offset, true) !== 0x02014b50) throw new Error('zip 中央目录损坏')
    const method = view.getUint16(offset + 10, true)
    const compressedSize = view.getUint32(offset + 20, true)
    const uncompressedSize = view.getUint32(offset + 24, true)
    const nameLength = view.getUint16(offset + 28, true)
    const extraLength = view.getUint16(offset + 30, true)
    const commentLength = view.getUint16(offset + 32, true)
    const localOffset = view.getUint32(offset + 42, true)
    const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLength))
    offset += 46 + nameLength + extraLength + commentLength
    if (name.endsWith('/')) continue
    if (view.getUint32(localOffset, true) !== 0x04034b50) throw new Error('zip 本地文件头损坏')
    const localNameLength = view.getUint16(localOffset + 26, true)
    const localExtraLength = view.getUint16(localOffset + 28, true)
    const dataStart = localOffset + 30 + localNameLength + localExtraLength
    const compressed = bytes.subarray(dataStart, dataStart + compressedSize)
    const data = method === 0 ? Buffer.from(compressed) : method === 8 ? inflateRawSync(compressed) : null
    if (!data) throw new Error(`不支持的 zip 压缩方式：${method}`)
    if (data.byteLength !== uncompressedSize) throw new Error('zip 文件大小不符')
    files.push({ path: name, bytes: data })
  }
  return files
}

function hashFiles(files) {
  const hash = createHash('sha256')
  for (const file of [...files].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))) {
    hash.update(file.path)
    hash.update('\0')
    hash.update(file.bytes)
    hash.update('\0')
  }
  return hash.digest('hex')
}

function stableJson(value) {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableJson(value[key])}`)
      .join(',')}}`
  }
  return JSON.stringify(value)
}

function validatePackage(pluginId, sourceManifest, files) {
  const manifestFile = files.find((file) => file.path === 'plugin.json')
  if (!manifestFile) throw new Error(`${pluginId}: 包内缺少 plugin.json`)
  let packaged
  try {
    packaged = JSON.parse(new TextDecoder().decode(manifestFile.bytes))
  } catch {
    throw new Error(`${pluginId}: 包内 plugin.json 不是合法 JSON`)
  }
  if (stableJson(sourceManifest) !== stableJson(packaged)) {
    throw new Error(`${pluginId}: plugins/${pluginId}/plugin.json 与包内 plugin.json 不一致，请重新 knock build / knock publish`)
  }
  const paths = new Set(files.map((file) => file.path))
  for (const command of sourceManifest.commands ?? []) {
    if (!paths.has(`bundles/${command.name}.js`)) {
      throw new Error(`${pluginId}: 包内缺少 bundles/${command.name}.js`)
    }
  }
  for (const widget of sourceManifest.widgets ?? []) {
    if (!paths.has(`bundles/widget-${widget.name}.js`)) {
      throw new Error(`${pluginId}: 包内缺少 bundles/widget-${widget.name}.js`)
    }
  }
  if (sourceManifest.resources && !paths.has('bundles/resources.js')) {
    throw new Error(`${pluginId}: 包内缺少 bundles/resources.js`)
  }
}

function permissionLabels(capabilities) {
  const labels = []
  for (const [key, value] of Object.entries(capabilities)) {
    if (value === undefined || value === null || value === false) continue
    if (Array.isArray(value) && value.length === 0) continue
    const label = CAPABILITY_LABELS[key]
    if (label) labels.push(label)
  }
  return labels
}

const plugins = []
for (const dir of readdirSync(pluginsRoot).sort()) {
  const manifestPath = join(pluginsRoot, dir, 'plugin.json')
  if (!existsSync(manifestPath)) continue
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  if (manifest.id !== dir) {
    console.error(`${dir}: 目录名必须与 plugin.json 的 id（${manifest.id}）一致`)
    process.exit(1)
  }
  const packagePath = join(packagesRoot, `${manifest.id}.zip`)
  if (!existsSync(packagePath)) {
    console.error(`缺少 ${manifest.id} 的包：${packagePath}（请在插件项目里运行 knock build 后通过 knock publish 提交）`)
    process.exit(1)
  }
  const zip = readFileSync(packagePath)
  const files = readZip(zip)
  try {
    validatePackage(manifest.id, manifest, files)
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exit(1)
  }
  plugins.push({
    id: manifest.id,
    name: manifest.name,
    title: manifest.title,
    description: manifest.description,
    author: manifest.author,
    version: manifest.version,
    build: manifest.build,
    icon: manifest.icon,
    categories: manifest.categories,
    keywords: manifest.keywords ?? [],
    permissions: permissionLabels(manifest.capabilities ?? {}),
    downloadUrl: `${baseUrl}/${manifest.id}.zip`,
    hash: hashFiles(files),
    size: zip.length,
    minRuntime: manifest.runtime?.nsh,
  })
}

let existing = null
try {
  existing = JSON.parse(readFileSync(outputPath, 'utf8'))
} catch {}
const unchanged = existing && JSON.stringify(existing.plugins) === JSON.stringify(plugins)
const next = {
  version: 1,
  updatedAt: unchanged && existing.updatedAt ? existing.updatedAt : new Date().toISOString(),
  plugins,
}
writeFileSync(outputPath, `${JSON.stringify(next, null, 2)}\n`)
console.log(`marketplace.json：${plugins.length} 个插件${unchanged ? '（未变化）' : ''}`)

import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pluginsRoot = join(root, 'plugins')
const packagesRoot = join(root, 'packages')
const tmpRoot = join(root, '.tmp')

function crc32(bytes) {
  let crc = 0xffffffff
  for (let index = 0; index < bytes.length; index += 1) {
    crc ^= bytes[index]
    for (let bit = 0; bit < 8; bit += 1) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1
  }
  return (crc ^ 0xffffffff) >>> 0
}

function createZip(files) {
  const encoder = new TextEncoder()
  const chunks = []
  const entries = []
  let offset = 0
  for (const file of files) {
    const name = encoder.encode(file.path)
    const crc = crc32(file.bytes)
    const size = file.bytes.length
    const header = new Uint8Array(30 + name.length)
    const view = new DataView(header.buffer)
    view.setUint32(0, 0x04034b50, true)
    view.setUint16(4, 20, true)
    view.setUint16(6, 0x0800, true)
    view.setUint32(14, crc, true)
    view.setUint32(18, size, true)
    view.setUint32(22, size, true)
    view.setUint16(26, name.length, true)
    header.set(name, 30)
    chunks.push(header, file.bytes)
    entries.push({ name, crc, size, offset })
    offset += header.length + size
  }
  const dirStart = offset
  for (const entry of entries) {
    const header = new Uint8Array(46 + entry.name.length)
    const view = new DataView(header.buffer)
    view.setUint32(0, 0x02014b50, true)
    view.setUint16(4, 20, true)
    view.setUint16(6, 20, true)
    view.setUint16(8, 0x0800, true)
    view.setUint32(16, entry.crc, true)
    view.setUint32(20, entry.size, true)
    view.setUint32(24, entry.size, true)
    view.setUint16(28, entry.name.length, true)
    view.setUint32(42, entry.offset, true)
    header.set(entry.name, 46)
    chunks.push(header)
    offset += header.length
  }
  const eocd = new Uint8Array(22)
  const ev = new DataView(eocd.buffer)
  ev.setUint32(0, 0x06054b50, true)
  ev.setUint16(8, entries.length, true)
  ev.setUint16(10, entries.length, true)
  ev.setUint32(12, offset - dirStart, true)
  ev.setUint32(16, dirStart, true)
  chunks.push(eocd)
  const out = new Uint8Array(offset + eocd.length)
  let position = 0
  for (const chunk of chunks) {
    out.set(chunk, position)
    position += chunk.length
  }
  return out
}

function buildEntry(pluginDir, entry, name) {
  const out = join(tmpRoot, name)
  mkdirSync(out, { recursive: true })
  const result = spawnSync('nsh', ['build', join(pluginDir, entry), '-o', out], { cwd: root, stdio: 'inherit' })
  if (result.error) {
    console.error(`无法运行 nsh：${result.error.message}`)
    process.exit(1)
  }
  if (result.status !== 0) process.exit(1)
  return new Uint8Array(readFileSync(join(out, 'bundle.js')))
}

rmSync(tmpRoot, { recursive: true, force: true })
mkdirSync(packagesRoot, { recursive: true })

for (const dir of readdirSync(pluginsRoot).sort()) {
  const pluginDir = join(pluginsRoot, dir)
  const manifestPath = join(pluginDir, 'plugin.json')
  if (!existsSync(manifestPath)) continue
  const manifestText = readFileSync(manifestPath, 'utf8')
  const manifest = JSON.parse(manifestText)
  const files = [{ path: 'plugin.json', bytes: new TextEncoder().encode(manifestText) }]
  for (const command of manifest.commands) {
    files.push({
      path: `bundles/${command.name}.js`,
      bytes: buildEntry(pluginDir, command.entry, `${manifest.id}/${command.name}`),
    })
  }
  for (const widget of manifest.widgets ?? []) {
    files.push({
      path: `bundles/widget-${widget.name}.js`,
      bytes: buildEntry(pluginDir, widget.entry, `${manifest.id}/widget-${widget.name}`),
    })
  }
  if (manifest.resources) {
    files.push({
      path: 'bundles/resources.js',
      bytes: buildEntry(pluginDir, manifest.resources.entry, `${manifest.id}/resources`),
    })
  }
  const zip = createZip(files)
  writeFileSync(join(packagesRoot, `${manifest.id}.zip`), zip)
  console.log(`已打包 ${manifest.id} ${manifest.version}+${manifest.build} (${zip.length} B)`)
}

rmSync(tmpRoot, { recursive: true, force: true })

const generated = spawnSync(process.execPath, [join(root, 'scripts', 'generate-marketplace.mjs')], {
  cwd: root,
  stdio: 'inherit',
})
process.exit(generated.status ?? 0)

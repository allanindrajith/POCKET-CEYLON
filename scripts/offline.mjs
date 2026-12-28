// The offline Vite target inlines dynamic imports. Embed its entry and every referenced resource.
import { readFileSync as read, writeFileSync as write, readdirSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
const hashes = {}
const dir = 'dist-offline/',
  out = 'Pocket-Ceylon-7.2.0.html'
import { guide } from '../src/places.js'
import { newReadings } from '../src/fieldNotes.js'
const mime = {
  mp3: 'audio/mpeg',
  ttf: 'font/ttf',
  woff2: 'font/woff2',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  bin: 'application/octet-stream',
}
const manifest = JSON.parse(read('src/atlas/data.json'))
const townList = JSON.parse(read('src/atlas/towns.json'))
const modes = JSON.parse(read('src/atlas/connections.json'))
if (
  modes.length !== townList.length + manifest.places.length + Object.keys(manifest.areas).length ||
  /[^0123]/.test(modes)
)
  throw Error('Run npm run connections to update the road matches')
const borders = JSON.parse(read('src/atlas/divisions.json'))
for (const area of Object.values(manifest.areas))
  if (!borders[area.d]?.length) throw Error('Unknown district ' + area.d)
import { scenes } from '../src/atlas/studios.js'
const registry = JSON.parse(read('src/atlas/registry.json'))
const sceneIds = [...Object.keys(manifest.areas), ...manifest.places.map((p) => p.id)]
if (sceneIds.length !== Object.keys(registry).length || sceneIds.some((id) => !registry[id]))
  throw Error('Rebuild scene index')
const wonders = JSON.parse(read('src/wonders/manifest.json'))
import { scenes as wonderScenes } from '../src/wonders/catalog.js'
const expected = wonderScenes.flatMap((s) => ['', '-v1', '-v2'].map((k) => 'wonders/' + s.id + k + '.webp'))
if (wonders.length !== expected.length || expected.some((name) => !wonders.includes(name)))
  throw Error('Run node scripts/wonders.mjs to update Wonders paths')
const files = [
  'addresses',
  'roads',
  'island',
  'basemap',
  'streets',
  'relief',
  'atlas',
  ...Object.keys(scenes),
].map((x) => x + '.bin')
files.push(...wonders)
import { naturalModels } from '../src/atlas/nature.js'
const falls = manifest.places.flatMap((p) => naturalModels(p)).filter((s) => s.startsWith('cascade-'))
for (const id of new Set(falls)) files.push('cascades/' + id + '.webp')
for (const id of Object.keys(newReadings)) files.push('audio/' + id + '.mp3')
for (const id of guide) files.push('audio/' + id + '.mp3')
const allArt = new Set(
  [
    ...manifest.places.map((x) => x.photo),
    ...Object.values(manifest.areas).map((a) => a.cover),
    ...Object.values(registry).map(([i]) =>
      i < Object.keys(manifest.areas).length
        ? 'v' + i
        : 'm' + Math.floor((i - Object.keys(manifest.areas).length) / 36),
    ),
    'reef',
    'ocean',
    'stupa',
    ...['n', 's'].flatMap((i) => [0, 1, 2, 3].map((n) => i + '-' + n)),
  ].filter(Boolean),
)
for (let name of allArt) files.push('art/' + name + '.webp')
function inside(n) {
  if (!existsSync('public/' + n) || !mime[n.split('.').pop()]) throw Error('Unresolved file ' + n)
  const bytes = read('public/' + n)
  hashes[n] = createHash('sha256').update(bytes).digest('hex')
  if (!bytes.length) throw Error('Empty asset ' + n)
  return 'data:' + mime[n.split('.').pop()] + ';base64,' + bytes.toString('base64')
}
const assets = Object.fromEntries(files.map((f) => ['/' + f, inside(f)]))
let html = read(dir + 'index.html', 'utf8')
const refs = [...html.matchAll(/(?:href|src)="\/(assets\/[^"]+\.(?:css|js))"/g)].map((m) => m[1])
const names = readdirSync(dir + 'assets')
if (
  !refs.some((n) => n.endsWith('.js')) ||
  !refs.some((n) => n.endsWith('.css')) ||
  names.some((n) => !refs.includes('assets/' + n))
)
  throw Error('Orphaned output. Check offline inlining and worker packaging.')
let css = refs
  .filter((n) => n.endsWith('.css'))
  .map((n) => read(dir + n, 'utf8'))
  .join('\n')
  .replace(/url\(["']?\/([^"')]+)["']?\)/g, (_, path) => 'url(' + inside(path) + ')')
let js = refs
  .filter((n) => n.endsWith('.js'))
  .map((n) => read(dir + n, 'utf8'))
  .join('\n')
  .replace(/<\/script/gi, '<\\/script')
html = html
  .replace(/<link\s[^>]*>/g, '')
  .replace(/<script\s[^>]*><\/script>/g, '')
  .replace(
    '</head>',
    () => '<link rel="icon" href="' + inside('symbol.svg') + '"><style>' + css + '</style></head>',
  )
  .replace(
    '</body>',
    () =>
      '<script>window.CEYLON_ASSETS=' +
      JSON.stringify(assets) +
      '</script><script type="module">' +
      js +
      '</script></body>',
  )
if (/(?:src|href)="\/assets\//.test(html) || !js.includes('onmessage') || css.includes('url(/'))
  throw Error('Resources missing')
const hashed = Object.entries(hashes)
for (const [name, digest] of hashed) {
  const original = inside(name)
  if (
    !html.includes(original) ||
    createHash('sha256')
      .update(Buffer.from(original.split(',')[1], 'base64'))
      .digest('hex') !== digest
  )
    throw Error('Incomplete offline resource ' + name)
}
write('reports/offline-hashes.json', JSON.stringify(hashes, null, 2))
write(out, html)
console.log(out, files.length, 'resources', Math.ceil(html.length / 1e6) + ' MB')

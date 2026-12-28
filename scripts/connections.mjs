import { readFileSync as read, writeFileSync as write } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { network } from '../src/atlas/graph.js'
const raw = gunzipSync(read('public/roads.bin'))
const net = network(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength))
const { areas, places } = JSON.parse(read('src/atlas/data.json'))
const towns = JSON.parse(read('src/atlas/towns.json'))
const points = [...Object.values(areas), ...places, ...towns.map(([, x, y]) => ({ x, y }))]
const out = points.map((p) =>
  p.island ? 0 : (net.snap(p, false, 650) ? 1 : 0) + (net.snap(p, true, 270) ? 2 : 0),
)
write('src/atlas/connections.json', JSON.stringify(out.join('')))
console.log(
  net.date,
  points.length,
  out.filter((x) => x & 1).length,
  'car',
  out.filter((x) => x & 2).length,
  'foot',
)

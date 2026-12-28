import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { network } from '../src/atlas/graph.js'
import { get, routes } from '../src/atlas/catalog.js'
const data = gunzipSync(readFileSync('public/roads.bin'))
const g = network(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength))
const out = []
for (const ids of [
  ['matara', 'colombo'],
  ['matara', 'light', 'w195275709', 'colombo'],
  ['matara', 'galle', 'colombo'],
  ['colombo', 'matara'],
  ['matara', 'nuwaraeliya'],
  ['matara', 'ella', 'nuwaraeliya'],
  ['matale', 'nuwaraeliya'],
  ['kandy', 'galle'],
  ['jaffna', 'trincomalee'],
  ['colombo', 'yala'],
  ...routes.map((w) => w.ids),
]) {
  const walk = routes.some((w) => w.ids === ids)
  const r = g.route({ stops: ids.map(get), walk, avoid: ids.includes('galle') && ids.includes('matara') })
  for (const [i, l] of r.legs.entries()) {
    const pts = l.points
    const bends = pts
      .flatMap(([x, y], j) => {
        if (!j || j === pts.length - 1) return []
        const [a, b] = pts[j - 1],
          [c, d] = pts[j + 1]
        const angle = Math.abs(
          Math.atan2((y - b) * (c - x) - (x - a) * (d - y), (x - a) * (c - x) + (y - b) * (d - y)),
        )
        return [{ j, angle }]
      })
      .sort((a, b) => b.angle - a.angle)
      .slice(0, 24)
    const idx = [...new Set([0, ...bends.map((b) => b.j), pts.length - 1])].sort((a, b) => a - b)
    out.push({
      name: ids[i] + ' → ' + ids[i + 1],
      mode: r.mode,
      meters: Math.round(l.meters),
      seconds: Math.round(l.seconds),
      samples: idx.map((j) => pts[j].slice(0, 2)),
    })
  }
}
mkdirSync('reports', { recursive: true })
writeFileSync('reports/bends.json', JSON.stringify(out))

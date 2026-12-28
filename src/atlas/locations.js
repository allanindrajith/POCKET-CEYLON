import { unzip, backdrop } from './service.js'
import { normal, validPoint } from './catalog.js'
let loading
export function localAddresses() {
  if (!loading)
    loading = Promise.all([unzip('addresses'), backdrop()])
      .then(([bin, b]) => {
        const addresses = JSON.parse(new TextDecoder().decode(bin))
        const out = [],
          seen = new Set()
        for (const [name, x, y] of [...addresses, ...b.roads]) {
          const key = normal(name),
            cell = key + '|' + Math.round(x / 1600) + '|' + Math.round(y / 1600)
          if (seen.has(cell) || !validPoint({ x, y })) continue
          seen.add(cell)
          out.push({ name, key, x, y, id: '~' + x + ',' + y + ':' + name.slice(0, 220), streetRef: true })
        }
        return out
      })
      .catch((e) => {
        loading = null
        throw e
      })
  return loading
}
export function matches(q, records, limit = 4) {
  const v = normal(q)
  if (!records || v.length < 3) return []
  return records
    .filter((r) => r.key.includes(v))
    .sort((a, b) => a.key.indexOf(v) - b.key.indexOf(v) || a.key.length - b.key.length)
    .slice(0, limit)
}

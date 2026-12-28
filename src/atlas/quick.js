import { all, normal, sights } from './catalog.js'
const dictionary = [...all, ...sights].flatMap((p) => {
  const words = [p.name, p.si, p.ta, ...p.name.split(/[ ·,]/), ...(p.aliases || '').split('|')]
  return [...new Set(words.filter(Boolean).map(normal))].map((word) => ({ word, p }))
})
// One missing, substituted, transposed or extra character. Never silently change a route endpoint.
function similar(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false
  if (a.length > b.length) return similar(b, a)
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  if (b.length > a.length) return a.slice(i) === b.slice(i + 1)
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && b[i] === a[i + 1] && a.slice(i + 2) === b.slice(i + 2))
  )
}
export function alternatives(query) {
  const key = normal(query),
    picks = new Set()
  if (key.length < 4 || key.length > 72) return []
  for (const { word, p } of dictionary) {
    if (similar(key, word)) picks.add(p)
    if (picks.size === 5) break
  }
  return [...picks]
}

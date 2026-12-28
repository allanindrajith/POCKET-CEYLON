import { pickIds } from './districts.js'
import { get, sights } from './catalog.js'
import picks from './picks.json' with { type: 'json' }

// An ordered edit of places. The IDs continue to point at the one shared catalogue.
const districtOrder = new Map([...pickIds].map((id, i) => [id, i]))
const rank = new Map(picks.map((id, i) => [id, i]))
export const spotlights = picks.map(get)
export const recent = sights.filter((p) => p.edition === 42)
export const islandFinds = sights.filter((p) => p.edition === 50)
const leads = [
  'w397127869',
  'w1000695194',
  'w320728683',
  'n10273218020',
  'n2343128711',
  'w139266202',
  'w318402035',
  'w128806486',
  'n11096423467',
  'w278865151',
  'w494233369',
  'w278510573',
]
const leadRanks = new Map(leads.map((id, i) => [id, i]))
const findRank = (p) => leadRanks.get(p.id) ?? (p.road & 1 ? 20 : p.road ? 30 : 40)
export function inCollection(p, id) {
  if (id === 'District picks') return pickIds.has(p.id)
  if (id === 'Highlights') return rank.has(p.id)
  if (id === 'Island finds') return p.edition === 50
  if (id === 'New guides') return p.edition === 42
  return true
}
export function discoveryOrder(rows, id) {
  if (id === 'District picks') rows.sort((a, b) => districtOrder.get(a.id) - districtOrder.get(b.id))
  if (id === 'Island finds') rows.sort((a, b) => findRank(a) - findRank(b))
  if (id === 'Highlights') rows.sort((a, b) => rank.get(a.id) - rank.get(b.id))
  if (id === 'New guides') rows.sort((a, b) => (rank.get(a.id) ?? 999) - (rank.get(b.id) ?? 999))
  return rows
}

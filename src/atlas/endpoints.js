import { find, get, isPettah, normal, parseCoordinates } from './catalog.js'

// Typing and clicking Done must not silently take the first fuzzy search hit.
// Prefer a named destination to a same-name business. Addresses and ambiguous
// places need a deliberate selection from the list.
const townAliases = new Map([
  ['kolamba', 'colombo'],
  ['kolombo', 'colombo'],
  ['colombocity', 'colombo'],
  ['mathara', 'matara'],
  ['maathara', 'matara'],
  ['mathale', 'matale'],
  ['maathale', 'matale'],
  ['mahanuwara', 'kandy'],
  ['nuwareliya', 'nuwaraeliya'],
  ['nuwaraeliyatown', 'nuwaraeliya'],
  ['gallecity', 'galle'],
  ['gaalla', 'galle'],
  ['yapanaya', 'jaffna'],
  ['yalpanam', 'jaffna'],
])
export function exactEndpoint(text) {
  const pin = parseCoordinates(text)
  if (pin) return pin
  const key = normal(text)
  if (!key) return null
  if (isPettah(text)) return get('pettah')
  if (townAliases.has(key)) return get(townAliases.get(key))
  const exact = find(text, true, 26).filter((p) =>
    [p.name, p.si, p.ta, ...(p.aliases || '').split('|')].some((v) => normal(v) === key),
  )
  const destinations = exact.filter((p) => p.d)
  if (destinations.length === 1) return destinations[0]
  return exact.length === 1 ? exact[0] : null
}
function suggestedTitle(from, to) {
  const a = get(from),
    b = get(to)
  if (!a || !b || a.custom || b.custom || a.streetRef || b.streetRef) return ''
  const label = a.name + ' to ' + b.name
  return label.length <= 80 ? label : ''
}
// One undo step for the entire edit, including a reversal during typing.
export function endpointPatch(trip, changes, reverse = false) {
  let { from, to } = { ...trip, ...changes }
  if (from && from === to) return null
  const patch = {}
  if (trip.from !== from || trip.to !== to) patch.retainPin = false
  if (reverse) {
    const start = from
    from = to
    to = start
    patch.stops = trip.stops
      .slice()
      .reverse()
      .map((s) => ({ ...s, day: trip.days - s.day + 1 }))
  }
  if (trip.name && trip.name === suggestedTitle(trip.from, trip.to)) {
    patch.name = suggestedTitle(from, to) || 'My Sri Lanka journey'
  }
  return { ...patch, from, to }
}

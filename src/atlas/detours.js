import { get } from './catalog.js'

// Compare a stop with the actual baseline road, including short curved segments.
// Along is cumulative distance from the origin, so suggestions work in both directions.
export function proximity(place, direct) {
  let distance = Infinity,
    along = 0
  for (const leg of direct.legs) {
    const ps = leg.points
    for (let i = 1; i < ps.length; i++) {
      const [x, y, s] = ps[i - 1],
        [u, v, e] = ps[i]
      const dx = (u - x) * 1.103,
        dy = (v - y) * 1.106,
        ax = (place.x - x) * 1.103,
        ay = (place.y - y) * 1.106
      const f = Math.min(1, Math.max(0, (dx * ax + dy * ay) / (dx * dx + dy * dy || 1)))
      const d = (ax - f * dx) ** 2 + (ay - f * dy) ** 2
      if (d < distance) {
        distance = d
        along = s + (e - s) * f
      }
    }
  }
  return { distance: Math.sqrt(distance), along }
}
export function compareStops(t, stops, direct) {
  if (!direct?.legs?.length || !stops.length) return null
  const limit = t.walk ? 1200 : 20000
  const visits = stops.map((stop) => ({ stop, p: get(stop.id) })).filter((v) => v.p)
  for (let item of visits) Object.assign(item, proximity(item.p, direct))
  const matches = visits.filter(
    ({ stop, distance }) => stop.id !== t.from && stop.id !== t.to && distance <= limit,
  )
  // Never move appointments to another day or reorder locked waypoints.
  if (!matches.some((o) => o.stop.locked))
    matches.sort((a, b) => a.stop.day - b.stop.day || a.along - b.along)
  const far = visits.filter((o) => o.distance > limit).sort((a, b) => b.distance - a.distance)
  return {
    matches: matches.map((o) => o.stop),
    far,
    km: direct.legs.reduce((d, l) => d + l.meters, 0) / 1000,
  }
}
export function shouldSetAside(trip, change, reverse) {
  return (
    !reverse &&
    !!(trip.from && trip.to && trip.stops.length && (trip.from !== change.from || trip.to !== change.to))
  )
}

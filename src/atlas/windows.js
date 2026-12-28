// Read only the simple weekly expressions found in the local snapshot.
// Unrecognised expressions, holidays and overnight ranges need a local check.
const days = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
export function windowStatus(hours, date, at, seconds) {
  if (!hours) return 'unknown'
  if (hours === '24/7') return 'within'
  const day = new Date(Date.parse(date) + at * 1000).getUTCDay()
  const now = at % 86400
  for (const part of hours.split(';')) {
    const found = part.trim().match(/^(?:([A-Za-z,\s-]+)\s+)?(\d\d?):(\d\d)-(\d\d?):(\d\d)$/)
    if (!found) return 'unknown'
    const [, range, h, m, endH, endM] = found
    const start = (+h * 60 + +m) * 60,
      end = (+endH * 60 + +endM) * 60
    if (end <= start) return 'unknown'
    let match = !range
    if (range)
      for (const item of range.split(',')) {
        const [a, b = a] = item
          .trim()
          .split('-')
          .map((n) => days.indexOf(n))
        if (a < 0 || b < 0) return 'unknown'
        if ((day - a + 7) % 7 <= (b - a + 7) % 7) match = true
      }
    if (match && start <= now && now + seconds <= end) return 'within'
  }
  return 'outside'
}
export function sunset(date, p) {
  // NOAA fractional year approximation at 18:00, local standard time, solar zenith 90.833°.
  const d = new Date(date + 'T00:00:00Z')
  if (!Number.isFinite(+d)) return null
  const year = d.getUTCFullYear(),
    n = (+d - Date.UTC(year, 0, 1)) / 86400000
  const days = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000
  const rad = Math.PI / 180,
    g = ((2 * Math.PI) / days) * (n + 0.25),
    lat = (p.y / 1e5) * rad
  const eq =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(g) -
      0.032077 * Math.sin(g) -
      0.014615 * Math.cos(2 * g) -
      0.040849 * Math.sin(2 * g))
  const decl =
    0.006918 -
    0.399912 * Math.cos(g) +
    0.070257 * Math.sin(g) -
    0.006758 * Math.cos(2 * g) +
    0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) +
    0.00148 * Math.sin(3 * g)
  const angle =
    Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat) * Math.cos(decl)) - Math.tan(lat) * Math.tan(decl)) /
    rad
  return (720 - (4 * p.x) / 1e5 - eq + 4 * angle + 330) * 60
}

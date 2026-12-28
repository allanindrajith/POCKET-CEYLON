// The list and road geometry remain exhaustive. The canvas shows representative
// labels in screen-space cells, with the route and selected point reserved first.
export function roadPins(markers, selected, pt, w, h, route, scale, fitK) {
  const required = markers.filter((m) => m.num || m.id === selected)
  if (markers.length <= 8) return markers
  const picked = required.slice()
  const budget = w < 530 ? 6 : w < 950 ? 11 : 16
  const columns = Math.max(3, Math.ceil(w / 210)),
    rows = Math.max(3, Math.ceil(h / 145))
  const gap = w < 530 ? 62 : 93
  const used = picked.map((m) => pt(m.x, m.y))
  const tiles = new Set()
  const overview = route && scale < fitK * 1.18
  for (const m of markers) {
    if (m.num || m.id === selected || (overview && !m.light)) continue
    const [x, y] = pt(m.x, m.y)
    if (x < 16 || y < 53 || x > w - 16 || y > h - 33) continue
    if (x > w - 79 && Math.abs(y - h / 2) < 125) continue
    if (route && x < w * 0.37 && y > h * 0.68) continue
    const key = Math.floor((x / w) * columns) + columns * Math.floor((y / h) * rows)
    if (tiles.has(key) || used.some(([a, b]) => Math.hypot(a - x, b - y) < gap)) continue
    tiles.add(key)
    used.push([x, y])
    picked.push(m)
    if (picked.length >= required.length + budget) break
  }
  return picked
}

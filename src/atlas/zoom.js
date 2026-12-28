import { clearingsById } from '../world/habitats.js'
import { priorityNature, studyThumb } from './nature.js'
import { pickIds } from './districts.js'
// A shared, bounded pool of interactive labels. Zoom never changes the planned route.
import { all, sights, areas, get, travel, classic } from './catalog.js'
import { places, indexed } from '../places.js'
import { priority } from './highlights.js'
import { notes } from './finds.js'

const classics = new Set(Object.values(classic))
const areaRank = (p) => 2 + Math.min(5, Math.log2(1 + (p.count || 0)))
export const rankSight = (p) =>
  priorityNature(p) ||
  (classics.has(p.id) ? 10 : p.photo ? 8 : pickIds.has(p.id) ? 6 : notes[p.id] ? 6 : priority(p))
export const rankedSights = [...sights].sort((a, b) => rankSight(b) - rankSight(a))
export const discoveries = [...rankedSights, ...all]

// The stylised island has nine fixed anchors. Interpolate the other locations
// from the three closest anchors. Road maps always use the original coordinates.
export const anchors = places.map((p) => ({
  ...p,
  count: p.id === 'yala' ? areas.kirinde.count : areas[p.id].count,
}))
const geo = places.map((p) => ({ p, geo: areas[p.id] || get('yala') }))
function position(a) {
  const near = geo
    .map(({ p, geo }) => ({ p, geo, w: 1 / Math.max(200, travel(a, geo)) ** 2 }))
    .sort((a, b) => b.w - a.w)
    .slice(0, 3)
  const total = near.reduce((s, o) => s + o.w, 0)
  return [
    near.reduce((s, o) => s + ((o.p.position[0] + (a.x - o.geo.x) * 0.000047) * o.w) / total, 0),
    near.reduce((s, o) => s + ((o.p.position[1] - (a.y - o.geo.y) * 0.00005) * o.w) / total, 0),
    0.65,
  ]
}
for (const a of [areas.matara, areas.nuwaraeliya]) {
  const [x, y] = position(a)
  anchors.push({
    id: a.id,
    name: a.name,
    count: a.count,
    label: [x, y, 0.85],
    position: [x, y, 0.4],
    side: x > 0 ? 1 : -1,
    level: 1.21,
  })
}
let islandLocations
export function islandSites() {
  return (islandLocations ??= discoveries
    .filter((p) => !indexed[p.id])
    .map((p) => ({
      p,
      base: clearingsById[p.id] || position(p),
      score: clearingsById[p.id] ? 12.5 : p.kind ? rankSight(p) : areaRank(p),
    })))
}
export function reliefSites(model) {
  const skip = new Set(model.sites.map((o) => o.id))
  return discoveries
    .filter((p) => !skip.has(p.id))
    .map((p) => ({ p, base: model.project(p.x, p.y), score: p.kind ? rankSight(p) : areaRank(p) }))
    .filter((o) => Math.abs(o.base[0]) < 12.9 && Math.abs(o.base[1]) < 12.9)
}
// Work in screen coordinates so orbiting and panning use the same test as zoom.
// Keep all visible sights in the index, even when their captions cannot fit.
export const detailScale = 1.085
export function projectSights(V, zoom, w, h, sites, selected, skip) {
  const visible = []
  if (zoom < detailScale) return visible
  for (const { p, base, score } of sites) {
    if (skip?.has(p.id)) continue
    const [x, y] = V.at(...base)
    if (x < 0 || x > w || y < 0 || y > h) continue
    const distance = Math.hypot(x / w - 0.5, y / h - 0.5)
    const weight = p.id === selected ? 100 : score + (p.kind ? 2 : 0) - distance * (zoom > 2 ? 16 : 9)
    visible.push({ p, x, y, weight })
  }
  visible.sort((a, b) => b.weight - a.weight)
  return visible
}

// Give a high-ranked sight from each part of the frame an opportunity first.
// A second pass fills remaining space in dense towns. This never drops a place
// from the searchable list and has no effect on the waypoints or road graph.
export function distribute(visible, w, h) {
  const first = [],
    rest = [],
    cells = new Set(),
    towns = []
  const cols = w < 615 ? 3 : 5,
    rows = h < 420 ? 3 : 4
  for (const site of visible) {
    const cell = Math.floor((site.x * cols) / w) * (rows + 1) + Math.floor((site.y * rows) / h)
    if (!site.p.kind) towns.push(site)
    else if (cells.has(cell)) rest.push(site)
    else {
      cells.add(cell)
      first.push(site)
    }
  }
  // Alternate town names with sights so the local area remains recognisable.
  const ordered = first.concat(rest)
  let i = 0
  for (const place of towns) {
    if (i >= 6) break
    ordered.splice(2 + i * 3, 0, place)
    i++
  }
  return ordered.concat(towns.slice(i))
}

// Update the control before laying out the route or town names. On the first
// zoom it appears in the same frame as the additional points of interest.
export function sightFrame(V, zoom, w, h, sites, options = {}) {
  const vis = projectSights(V, zoom, w, h, sites, options.selected, options.skip)
  let control
  if (options.index) {
    const places = vis.filter((q) => q.p.kind).map((q) => q.p)
    if (zoom >= detailScale && options.anchors) {
      for (const { p, base } of options.anchors) {
        if (!p?.kind || !base) continue
        const [x, y] = V.at(...base)
        if (x >= 0 && x <= w && y >= 0 && y <= h && !places.some((row) => row.id === p.id)) places.push(p)
      }
    }
    control = options.index.update(places)
  }
  return { vis, control, zoom, w, h, selected: options.selected }
}

export function labelPool(layer, onPick) {
  const pool = [],
    dots = []
  function button(cache, i, p, title, compact = false) {
    let btn = cache[i]
    if (!btn) {
      btn = document.createElement('button')
      btn.type = 'button'
      btn.innerHTML = '<i></i><span></span>'
      btn.addEventListener('click', () => {
        const place = get(btn.dataset.sight)
        if (place && !btn.hidden) onPick(place)
      })
      cache.push(btn)
      layer.appendChild(btn)
    }
    if (btn.dataset.sight !== p.id || btn.lastElementChild.textContent !== title) {
      btn.dataset.sight = p.id
      btn.className = (compact ? 'sightDot' : 'localSight') + (p.kind ? ' attraction' : ' area')
      let img = btn.querySelector('img')
      if (!compact && priorityNature(p)) {
        if (!img) {
          img = document.createElement('img')
          img.alt = ''
          img.draggable = false
          btn.insertBefore(img, btn.lastElementChild)
        }
        img.src = studyThumb(p)
        btn.classList.add('natureBadge')
      } else img?.remove()
      btn.lastElementChild.textContent = title
      btn.title = [title, p.kind, areas[p.area]?.name || p.d].filter(Boolean).join(' · ')
      btn.setAttribute('aria-label', btn.title)
    }
    btn.hidden = false
    return btn
  }
  return ({ vis, control, zoom, w, h, selected }, occupied, name = (p) => p.name) => {
    if (control) occupied.push(control)
    const order = distribute(vis, w, h)
    const mobile = w < 615
    const cap = Math.min(
      mobile ? 6 : 11,
      Math.max(mobile ? 4 : 7, Math.round((zoom - 1) * 3 + (mobile ? 3 : 5))),
    )
    const dotCap = Math.min(mobile ? 10 : 22, Math.ceil((w * h) / 34500), Math.round(zoom * 4 + 4))
    const space = mobile ? 33 : Math.min(76, Math.max(36, 95 / zoom))
    let i = 0,
      j = 0,
      areasPlaced = 0
    const used = []
    const shown = new Set()
    const blocked = (l, t, r, b) =>
      occupied.some(([a, c, d, e]) => l < d + 4 && r > a - 4 && t < e + 4 && b > c - 4)
    for (const { p, x, y } of order) {
      if (i === cap) break
      if (!p.kind && areasPlaced >= Math.max(1, Math.floor(cap / 3))) continue
      if (/^(park|viewpoint|attraction|place|temple)\s*\d+$/i.test(p.name)) continue
      if (
        x < 9 ||
        x > w - 9 ||
        y < 10 ||
        y > h - 10 ||
        used.some(([a, b]) => Math.hypot(a - x, b - y) < space) ||
        blocked(x - 6, y - 6, x + 6, y + 6)
      )
        continue
      const title = name(p) || p.name
      const natural = priorityNature(p)
      const width = Math.min(
        mobile ? 151 : 207,
        Math.max(
          77,
          Math.ceil(
            title.length * (/[^\x00-\xff]/.test(title) ? 10 : 7.2) + (natural ? 65 : p.kind ? 36 : 22),
          ),
        ),
      )
      const height = natural ? (mobile ? 37 : 45) : mobile ? 29 : 32
      const variants = [
        [x - width / 2, y - height - 13],
        [x - width / 2, y + 13],
        [x + 15, y - height / 2],
        [x - width - 15, y - height / 2],
        [x - width + 18, y - height - 13],
        [x - 18, y - height - 13],
        [x - width + 18, y + 13],
        [x - 18, y + 13],
      ]
      for (let [l, t] of variants) {
        l = Math.round(l)
        t = Math.round(t)
        if (
          l < 5 ||
          t < 6 ||
          l + width > w - 6 ||
          t + height > h - 11 ||
          blocked(l, t, l + width, t + height)
        )
          continue
        const btn = button(pool, i++, p, title)
        btn.classList.toggle('isPicked', p.id === selected)
        btn.style.width = width + 'px'
        btn.style.height = height + 'px'
        btn.style.transform = 'translate3d(' + l + 'px,' + t + 'px,0)'
        btn.firstElementChild.style.transform =
          'translate(' + Math.round(x - l) + 'px,' + Math.round(y - t) + 'px)'
        used.push([x, y])
        if (!p.kind) areasPlaced++
        shown.add(p.id)
        occupied.push([l, t, l + width, t + height], [x - 7, y - 7, x + 7, y + 7])
        break
      }
    }
    // Small targets expose additional attractions without a stack of overlapping captions.
    for (const { p, x, y } of order) {
      if (j === dotCap) break
      if (
        !p.kind ||
        shown.has(p.id) ||
        x < 15 ||
        y < 15 ||
        x > w - 15 ||
        y > h - 15 ||
        used.some(([a, b]) => Math.hypot(a - x, b - y) < (mobile ? 34 : 43)) ||
        blocked(x - 13, y - 13, x + 13, y + 13)
      )
        continue
      const btn = button(dots, j++, p, name(p) || p.name, true)
      btn.classList.toggle('isPicked', p.id === selected)
      btn.style.transform = 'translate3d(' + Math.round(x - 13) + 'px,' + Math.round(y - 13) + 'px,0)'
      used.push([x, y])
      occupied.push([x - 13, y - 13, x + 13, y + 13])
    }
    while (i < pool.length) pool[i++].hidden = true
    while (j < dots.length) dots[j++].hidden = true
  }
}

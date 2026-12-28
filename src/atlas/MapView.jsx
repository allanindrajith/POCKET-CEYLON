import { roadPins } from './roadPins.js'
import { discoveries, detailScale } from './zoom.js'
import { bindMapInput } from '../world/input.js'
import divisions from './divisions.json' with { type: 'json' }
import React, { useRef, useEffect, useState } from 'react'
import { Plus, Minus, Scan, Compass } from 'lucide-react'
import { labels, get, districtOf } from './catalog.js'
import { backdrop, loadRoads } from './service.js'
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)),
  step = 3200
let cache, preparing
function prepare() {
  if (preparing) return preparing
  const map = new Map()
  function add(x, y, name, i) {
    const k = Math.floor(x / step) * 1000 + Math.floor(y / step)
    if (!map.has(k)) map.set(k, { st: [], bg: [], text: [] })
    map.get(k)[name].push(i)
  }
  preparing = Promise.all([backdrop(), loadRoads()])
    .then(([b, g]) => {
      const { xy, mode, start } = g
      const major = [[], [], [], [], []]
      for (let e = 0; e < mode.length; e++) {
        let k = mode[e] >> 4
        if (k < 5) major[k].push(e)
        const j = start[e]
        add(xy[j], xy[j + 1], 'st', e)
      }
      // Reject shapes outside the viewport before invoking the canvas stroker.
      // Very long dashed railway paths are costly even when clipped by the GPU.
      const bounds = (ps) => {
        let west = Infinity,
          east = -Infinity,
          north = -Infinity,
          south = Infinity
        for (const [x, y] of ps) {
          west = Math.min(x, west)
          east = Math.max(x, east)
          north = Math.max(y, north)
          south = Math.min(y, south)
        }
        ps.bounds = { west, east, north, south }
      }
      b.land.forEach(bounds)
      const large = []
      b.lines.forEach(([k, ps], i) => {
        bounds(ps)
        let x = ps[0][0],
          y = ps[0][1]
        if (ps.some(([a, c]) => Math.abs(a - x) > step || Math.abs(c - y) > step)) large.push(i)
        else add(x, y, 'bg', i)
      })
      b.roads.forEach((r, i) => add(r[1], r[2], 'text', i))
      return (cache = { b, g, map, major, large })
    })
    .catch((e) => {
      preparing = null
      throw e
    })
  return preparing
}
function initial(w, h, pts, detail, mini, card) {
  let l = 1e9,
    r = 0,
    t = 0,
    b = 1e9
  for (const p of pts) {
    const x = p.x ?? p[0],
      y = p.y ?? p[1]
    l = Math.min(l, x)
    r = Math.max(r, x)
    t = Math.max(t, y)
    b = Math.min(b, y)
  }
  if (!pts.length) {
    l = 7964000
    r = 8187000
    t = 985000
    b = 590000
  }
  let pad = mini ? 13 : w < 510 ? 44 : 78,
    top = mini ? 19 : h < 260 ? 40 : h < 420 ? 86 : 98,
    bot = mini ? 12 : h < 400 ? 58 : 76
  const edge = Math.max(130, detail ? 430 : 920)
  const k = clamp(
    Math.min(
      Math.max(58, w - pad * 2) / Math.max(edge, r - l),
      Math.max(50, h - top - bot) / Math.max(edge, t - b),
    ),
    0.00032,
    1.9,
  )
  const v = { x: (r + l) / 2, y: (t + b) / 2 + ((top - bot) * 0.5) / k, k }
  // Shift the viewport only when a section would disappear underneath the suggestion.
  if (card && !mini && w >= 860 && h > 544) {
    const edge = Math.min(442, w * 0.46) + 70
    let shift = 0
    for (const p of pts) {
      const x = w / 2 + ((p.x ?? p[0]) - v.x) * k,
        y = h / 2 + (v.y - (p.y ?? p[1])) * k
      if (y > h - 264) shift = Math.max(shift, edge - x)
    }
    if (shift > 0) {
      const spare = w / 2 - (r - v.x) * k - 80
      if (shift > spare) {
        v.k = Math.min(k, (w - edge - 80) / Math.max(1, r - l))
        v.x = (l + r) * 0.5 - ((edge - 80) * 0.5) / v.k
      } else v.x -= shift / k
    }
  }
  return v
}
function view(w, h, v) {
  const k = v.k,
    cx = w / 2 - v.x * k,
    cy = h / 2 + v.y * k
  return { k, pt: (x, y) => [x * k + cx, cy - y * k], rev: (x, y) => [(x - cx) / k, (cy - y) / k], cx, cy }
}
function paintBase(c, w, h, v, dark, silent = false) {
  const { k, pt, cx, cy, rev } = view(w, h, v),
    { g, b, map, major, large } = cache
  const sea = c.createRadialGradient(w * 0.52, h * 0.5, 0, w * 0.52, h * 0.5, Math.max(w, h) * 0.72)
  sea.addColorStop(0, dark ? '#0d4652' : '#87c9c8')
  sea.addColorStop(0.55, dark ? '#083541' : '#408e99')
  sea.addColorStop(1, dark ? '#052731' : '#185763')
  c.fillStyle = sea
  c.fillRect(0, 0, w, h)
  const st = [],
    bg = [],
    tx = []
  const [left, top] = rev(-55, -55),
    [right, bottom] = rev(w + 55, h + 55)
  const visible = ({ bounds: r }) => r.east > left && r.west < right && r.south < top && r.north > bottom
  if (k > 0.0025)
    for (
      let x = Math.max(2483, Math.floor(left / step) - 1);
      x <= Math.min(2567, Math.floor(right / step) + 1);
      x++
    )
      for (
        let y = Math.max(180, Math.floor(bottom / step) - 1);
        y <= Math.min(315, Math.floor(top / step) + 1);
        y++
      ) {
        const a = map.get(x * 1000 + y)
        if (!a) continue
        if (k > 0.014) {
          for (let e of a.st) st.push(e)
        }
        if (k > 0.0025) for (let e of a.bg) bg.push(e)
        if (k > 0.05) tx.push(...a.text)
      }
  c.lineJoin = c.lineCap = 'round'
  function trace(ps, close) {
    if (!visible(ps)) return
    let x = ps[0][0] * k + cx,
      y = cy - ps[0][1] * k
    c.moveTo(x, y)
    for (let j = 1; j < ps.length; j++) {
      // Consecutive points in the same exterior half-plane can be joined.
      if (j + 1 < ps.length) {
        if (x < -8) while (j + 1 < ps.length && ps[j + 1][0] < left && ps[j][0] < left) j++
        else if (x > w + 8) while (j + 1 < ps.length && ps[j + 1][0] > right && ps[j][0] > right) j++
        else if (y < -8) while (j + 1 < ps.length && ps[j + 1][1] > top && ps[j][1] > top) j++
        else if (y > h + 8) while (j + 1 < ps.length && ps[j + 1][1] < bottom && ps[j][1] < bottom) j++
      }
      const a = ps[j][0] * k + cx,
        z = cy - ps[j][1] * k
      if (Math.abs(x - a) + Math.abs(z - y) < 1.3) continue
      c.lineTo(a, z)
      x = a
      y = z
    }
    if (close) c.closePath()
  }
  c.beginPath()
  for (let p of b.land) trace(p, true)
  c.fillStyle = dark ? '#214750' : '#f6f0df'
  c.strokeStyle = dark ? '#3d6772' : '#b5e3dd'
  c.lineWidth = 4
  c.stroke()
  c.fill()
  const palette = dark
    ? ['', '', '#083344', '#083344', '#205748', '#256451', '#467176', '#c4a264', '#365560']
    : ['', '', '#8acdd4', '#8acdd4', '#c6dbb0', '#b6d9ad', '#b8ad95', '#f6dca4', '#e9e0ca']
  const geo = Array.from({ length: 9 }, () => [])
  for (const i of large.concat(bg)) {
    const [u, p] = b.lines[i]
    if (visible(p) && (!silent || u <= 5)) geo[u].push(p)
  }
  for (let u of [8, 4, 5, 7, 2, 3, 6]) {
    if (u === 6 && k < 0.012) continue
    c.beginPath()
    for (const ps of geo[u]) trace(ps, u !== 3 && u !== 6)
    if (u === 3 || u === 6) {
      c.strokeStyle = palette[u]
      c.lineWidth = u === 6 ? 1 : Math.min(9, 0.9 + k * 16)
      if (u === 6) c.setLineDash([4, 3])
      c.stroke()
      c.setLineDash([])
    } else {
      c.fillStyle = palette[u]
      c.fill()
    }
  }
  const roads = Array.from({ length: 11 }, () => [])
  if (k <= 0.014) {
    for (let j = 0; j <= (k < 0.003 ? 2 : k < 0.007 ? 3 : 4); j++) roads[j] = major[j]
  } else
    for (let e of st) {
      const m = g.mode[e] >> 4
      if ((m > 7 && k < 0.16) || (m > 5 && k < 0.035)) continue
      roads[m].push(e)
    }
  for (let u = 10; u >= 0; u--) {
    if (!roads[u].length) continue
    const { xy, start } = g
    c.beginPath()
    for (const e of roads[u]) {
      let j = start[e],
        end = start[e + 1],
        x = xy[j] * k + cx,
        y = cy - xy[j + 1] * k
      if (
        (x < -300 * k || x > w + 300 * k || y < -300 * k || y > h + 300 * k) &&
        (xy[end - 2] * k + cx < 0 ||
          xy[end - 2] * k + cx > w ||
          cy - xy[end - 1] * k < 0 ||
          cy - xy[end - 1] * k > h)
      )
        continue
      c.moveTo(x, y)
      for (j += 2; j < end; j += 2) {
        const a = xy[j] * k + cx,
          z = cy - xy[j + 1] * k
        if (Math.abs(a - x) + Math.abs(z - y) < 1 && j < end - 2) continue
        c.lineTo(a, z)
        x = a
        y = z
      }
    }
    const line = clamp(k * (u < 4 ? 15 : 7), 0.7, 11) * (u >= 8 ? 0.36 : 1)
    if (k > 0.065 && u < 8) {
      c.strokeStyle = dark ? '#153947' : '#d6cbb7'
      c.lineWidth = line + 1.4
      c.stroke()
    }
    c.strokeStyle = dark
      ? u <= 3
        ? '#829084'
        : u < 8
          ? '#4b6c6d'
          : '#537174'
      : u === 0
        ? '#eea369'
        : u < 3
          ? '#ebbd7d'
          : u < 5
            ? '#f5cf9b'
            : u >= 8
              ? '#c3ad91'
              : '#fffff7'
    c.lineWidth = line * (u === 0 ? 1.6 : u <= 2 ? 1.3 : 1)
    if (u >= 8) c.setLineDash([3, 3])
    c.stroke()
    c.setLineDash([])
  }
  if (silent) return
  let boxes = [],
    seen = new Set()
  function text(x, y, n, size, town) {
    if (x < 16 || x > w - 16 || y < 15 || y > h - 15 || seen.has(n)) return
    c.font = (town ? '700 ' : '500 ') + size + 'px DM, Arial'
    const rw = c.measureText(n).width / 2 + 6
    if (boxes.some(([xx, yy, r]) => Math.abs(x - xx) < rw + r && Math.abs(y - yy) < (town ? 29 : 19))) return
    boxes.push([x, y, rw])
    seen.add(n)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.lineWidth = 3.6
    c.strokeStyle = dark ? '#24434a' : '#fffcf1'
    c.strokeText(n, x, y)
    c.fillStyle = dark ? '#dbebe0' : town ? '#466258' : '#867968'
    c.fillText(n, x, y)
  }
  for (let kinds of [['city'], ['town'], ['village', 'suburb']]) {
    if ((k < 0.002 && kinds.includes('town')) || (k < 0.015 && kinds.includes('village'))) continue
    for (const a of labels)
      if (kinds.includes(a.town))
        text(...pt(a.x, a.y), a.name, kinds[0] === 'city' ? 15 : kinds[0] === 'town' ? 13 : 11, true)
  }
  if (k > 0.055)
    for (const i of tx) {
      const [name, x, y, u] = b.roads[i]
      if (u > 4 && k < 0.28) continue
      text(...pt(x, y), name, 11, false)
    }
}
function dot(c, x, y, r, fill, border = '#fffdf4', width = 2) {
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fillStyle = fill
  c.fill()
  c.strokeStyle = border
  c.lineWidth = width
  c.stroke()
}
function layers(
  c,
  w,
  h,
  v,
  {
    route,
    comparison,
    markers = [],
    selected,
    walk,
    mini,
    exploreZoom,
    sightIndex,
    fitK,
    fix,
    approach,
    district,
    boundaries,
    dark,
  },
  hits,
) {
  const { pt } = view(w, h, v)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  if ((district || boundaries) && !mini && v.k < 0.028) {
    c.save()
    for (const [d, shapes] of Object.entries(divisions)) {
      if (district && district !== d) continue
      c.strokeStyle = dark ? '#b5ebe69c' : district ? '#006363bf' : '#2878767a'
      c.fillStyle = dark ? '#fcdf5a14' : '#0a938511'
      c.lineWidth = district ? 1.9 : 1
      c.setLineDash(district ? [5, 4] : [3, 3])
      c.beginPath()
      for (const loop of shapes) {
        c.moveTo(...pt(...loop[0]))
        for (let i = 1; i < loop.length; i++) c.lineTo(...pt(...loop[i]))
        c.closePath()
      }
      if (district) c.fill()
      c.stroke()
    }
    c.restore()
  }
  if (comparison) {
    c.save()
    c.strokeStyle = '#7c3861'
    c.lineWidth = mini ? 2.5 : 5
    c.setLineDash(mini ? [4, 3] : [10, 6])
    for (const l of comparison.legs) {
      c.beginPath()
      for (const p of l.points) c.lineTo(...pt(p[0], p[1]))
      c.stroke()
    }
    c.restore()
  }
  if (route)
    for (const l of route.legs) {
      c.beginPath()
      for (const p of l.points) c.lineTo(...pt(p[0], p[1]))
      for (let [size, color] of [
        [10, '#ffffffc9'],
        [7, '#004754'],
        [3.5, '#00a195'],
      ]) {
        c.lineWidth = mini ? size * 0.47 : size
        c.strokeStyle = color
        if (walk) c.setLineDash([5, 6])
        c.stroke()
      }
      c.setLineDash([])
    }
  if (!mini && fix) {
    const [x, y] = pt(fix.x, fix.y)
    dot(c, x, y, Math.max(3, (fix.accuracy * v.k) / 1.105), '#2985ef23', '#2075ca8a', 1.5)
  }
  if (!mini && approach) {
    const [x, y] = pt(approach.x, approach.y)
    dot(c, x, y, 6, '#006456', '#fffdf3', 2)
  }
  const p = get(selected)
  for (let seg of p?.shape || []) {
    c.beginPath()
    for (let v of seg) c.lineTo(...pt(...v))
    c.strokeStyle = '#ca663c'
    c.lineWidth = 9
    c.stroke()
    c.strokeStyle = '#ffdf6d'
    c.lineWidth = 4
    c.stroke()
  }
  const boxes = mini
      ? []
      : route
        ? [{ x: w * 0.17, y: w < 510 ? 12 : 21, w: w * 0.66 }]
        : [{ x: 10, y: w < 510 ? 14 : 28, w: 143 }],
    spots = new Map()
  const detailed = !mini && exploreZoom && (v.k >= 0.0024 || v.k >= fitK * detailScale)
  if (detailed) {
    const skip = new Set(markers.map((p) => p.id))
    const visible = discoveries.filter(
      (p) => Math.abs(p.x - v.x) * v.k < w / 2 && Math.abs(p.y - v.y) * v.k < h / 2,
    )
    const rect = sightIndex?.current?.update(visible.filter((p) => p.kind))
    if (rect) boxes.push({ x: rect[0], y: rect[1], w: rect[2] - rect[0], h: rect[3] - rect[1] })
    const nearby = visible.filter((p) => !skip.has(p.id))
    markers = [
      ...markers.filter((p) => p.num || p.light || p.id === selected),
      ...nearby,
      ...markers.filter((p) => !p.num && !p.light && p.id !== selected),
    ]
  } else if (!mini && exploreZoom) sightIndex?.current?.update([])
  const overview = !mini && (route || exploreZoom)
  let items = overview ? roadPins(markers, selected, pt, w, h, !!route, v.k, fitK) : markers
  if (!overview && markers.length > 40 && !mini) {
    // Only process visible points. At national scale collapse by district,
    // then use screen-space clustering when the visitor zooms in.
    const visible = []
    const country = !detailed && v.k < 0.0024
    const groups = new Map()
    for (const p of markers) {
      if (p.num || p.id === selected) {
        visible.push(p)
        continue
      }
      if (Math.abs(p.x - v.x) * v.k > w / 2 || Math.abs(p.y - v.y) * v.k > h / 2) continue
      if (country && districtOf(p)) {
        const key = districtOf(p),
          prev = groups.get(key)
        if (!prev) groups.set(key, { ...p, countHere: 1, name: key, region: key })
        else {
          prev.countHere++
          prev.x += (p.x - prev.x) / prev.countHere
          prev.y += (p.y - prev.y) / prev.countHere
        }
      } else visible.push(p)
    }
    items = groups.size ? [...visible, ...groups.values()] : visible
  }
  const rank = (m) => (m.num === 'A' || m.num === 'B' ? 10 : m.id === selected ? 5 : m.num ? 3 : 0)
  const sorted = items.slice().sort((a, b) => rank(b) - rank(a))
  const draw = []
  const reserved = sorted.filter((m) => m.num || sorted.length <= 50).map((m) => pt(m.x, m.y))
  const coarse = !overview && !detailed && markers.length > 40 && v.k < 0.0024
  const cell = mini ? 9 : coarse ? 36 : markers.length > 100 ? (w < 510 ? 44 : 36) : 24
  for (const m of sorted) {
    const [x, y] = pt(m.x, m.y),
      active = m.id === selected,
      chosen = !!m.num
    if (x < 0 || y < 0 || x > w || y > h) continue
    const rr = mini ? 4 : active ? 13 : chosen ? 14 : m.light ? 6 : coarse ? 17 : 10
    const gx = Math.floor(x / cell),
      gy = Math.floor(y / cell)
    let clash
    if (!chosen && !active) {
      for (let i = gx - 1; i <= gx + 1 && !clash; i++)
        for (let j = gy - 1; j <= gy + 1; j++) {
          const item = spots.get(i * 10000 + j)
          if (item && (x - item.x) ** 2 + (y - item.y) ** 2 < cell * cell) {
            clash = item
            break
          }
        }
    }
    if (clash && !chosen) {
      if (overview) continue
      if (m.region && m.region !== clash.m.region) clash.m = { ...clash.m, mixed: true }
      clash.count += m.countHere || 1
      continue
    }
    const hit = { x, y, m, count: m.countHere || 1 }
    spots.set(gx * 10000 + gy, hit)
    hits.push(hit)
    let box
    if (
      !mini &&
      (active ||
        chosen ||
        ((!m.light || overview) && boxes.length < (w < 500 ? 5 : 12) && (!coarse || h > 270)))
    ) {
      const name = (m.num ? m.num + ' · ' : '') + (m.name.length > 28 ? m.name.slice(0, 26) + '…' : m.name)
      c.font = '700 12px DM, Arial'
      const tw = c.measureText(name).width + 18
      for (let [xx, yy] of [
        [x - tw / 2, y - rr - 33],
        [x + rr + 7, y - 13],
        [x - tw - rr - 7, y - 13],
        [x - tw / 2, y + rr + 6],
      ]) {
        if (
          reserved.some(
            ([a, b]) => (a !== x || b !== y) && a > xx - 16 && a < xx + tw + 16 && b > yy - 16 && b < yy + 42,
          ) ||
          (route && yy < (w < 510 ? 52 : 72)) ||
          xx < 3 ||
          xx + tw > w - 3 ||
          yy < 5 ||
          yy + 27 > h - 8 ||
          boxes.some(
            (b) => xx + tw > b.x - 6 && xx < b.x + b.w + 6 && yy + 30 > b.y && yy < b.y + (b.h || 30),
          )
        )
          continue
        box = hit.box = { x: xx, y: yy, w: tw, name }
        boxes.push(box)
        break
      }
    }
    draw.push(() => {
      c.save()
      c.shadowColor = '#0a283746'
      c.shadowBlur = 5
      c.shadowOffsetY = 2
      const r = mini ? rr : hit.count > 1 && !chosen && !active ? (coarse ? 16 : 13) : rr
      dot(
        c,
        x,
        y,
        r,
        m.gps && !chosen ? '#2271c6' : chosen || active ? '#ffcc64' : m.light ? '#d86738' : '#07515b',
        chosen || active ? '#043946' : '#fffefa',
        mini ? 1 : 2.4,
      )
      c.shadowBlur = 0
      c.shadowOffsetY = 0
      if (!mini) {
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.font = hit.count > 999 ? 'bold 10px DM, Arial' : 'bold 12px DM, Arial'
        c.fillStyle = chosen || active ? '#043946' : 'white'
        c.fillText(m.num || (hit.count > 1 && !active ? hit.count : '•'), x, y + 1)
        if (box) {
          c.fillStyle = active ? '#ffd36f' : chosen ? '#063f4a' : '#fffdf5'
          c.beginPath()
          c.roundRect(box.x, box.y, box.w, 26, 12)
          c.fill()
          c.fillStyle = chosen && !active ? '#fffdf5' : '#073f49'
          c.fillText(box.name, box.x + box.w / 2, box.y + 14)
        }
      }
      c.restore()
    })
  }
  draw.reverse().forEach((f) => f())
  if (!mini && fix) {
    const [x, y] = pt(fix.x, fix.y)
    dot(c, x, y, 7, '#2683df', '#ffffff', 2.6)
  }
}
export default function MapView(props) {
  const {
    mini = false,
    focusKey,
    focus = [],
    onPick,
    onDrop,
    position,
    dark = false,
    initialView,
    onView,
    detail = false,
    preview = false,
  } = props
  const root = useRef(),
    canvas = useRef(),
    car = useRef(),
    state = useRef({}),
    opts = useRef(),
    [status, set] = useState(cache ? '' : 'Loading local roads…'),
    [retry, bump] = useState(0)
  opts.current = props
  useEffect(() => {
    let dead = false
    const s = state.current,
      c = canvas.current,
      box = root.current
    const resize = () => {
      const w = box.clientWidth,
        h = box.clientHeight
      if (w < 1 || h < 1) return
      const d = Math.min(devicePixelRatio, 2)
      if (w !== s.w || h !== s.h || d !== s.d) {
        s.w = w
        s.h = h
        s.d = d
        c.width = w * d
        c.height = h * d
        if (s.edited && s.v && !mini) s.redraw()
        else s.reset(!s.v && !mini ? initialView : null)
      }
    }
    s.reset = (pose) => {
      s.edited = !!pose
      s.v = initial(s.w, s.h, opts.current.focus || [], opts.current.detail, mini, opts.current.card)
      s.fitK = s.v.k
      if (pose) s.v = { ...pose }
      s.redraw()
    }
    s.redraw = () => {
      // Save the pose during the gesture. A switch to Wonders can unmount
      // this view before a slow device has painted its next frame.
      if (dead || !s.w || !s.v) return
      const v = s.v
      opts.current.onView?.(v, s.edited)
      const scale = box.querySelector('.bar-scale')
      if (scale) {
        const aim = (78 / v.k) * 1.105,
          unit = Math.pow(10, Math.floor(Math.log10(aim))),
          m = (aim / unit > 5 ? 5 : aim / unit > 2 ? 2 : 1) * unit
        if (v.k !== s.scaleK) {
          s.scaleK = v.k
          scale.style.width = (m * v.k) / 1.105 + 'px'
          scale.textContent = m >= 1000 ? m / 1000 + ' km' : m + ' m'
        }
      }
      if (!cache || s.frame) return
      s.frame = requestAnimationFrame(() => {
        s.frame = 0
        const { v, w, h, d } = s
        if (!v || dead) return
        const ctx = c.getContext('2d')
        ctx.setTransform(d, 0, 0, d, 0, 0)
        paintBase(
          ctx,
          w,
          h,
          v,
          opts.current.dark,
          (opts.current.markers?.length > 8 || !!opts.current.route || mini) && v.k < 0.008,
        )
        s.hits = []
        layers(ctx, w, h, v, { ...opts.current, fitK: s.fitK }, s.hits)
        c.dataset.pinCount = String(s.hits.length)
        s.car?.()
      })
    }
    s.car = () => {
      if (!car.current || !s.v || !opts.current.position) return
      let p = opts.current.position
      const [x, y] = view(s.w, s.h, s.v).pt(p.x, p.y)
      car.current.style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(' + p.angle + 'rad)'
    }
    s.zoom = (amount, x = s.w / 2, y = s.h / 2) => {
      if (!s.v) return
      s.edited = true
      let v = s.v,
        old = v.k
      v.k = clamp(v.k * amount, 0.00028, 4)
      v.x += (x - s.w / 2) * (1 / old - 1 / v.k)
      v.y -= (y - s.h / 2) * (1 / old - 1 / v.k)
      s.redraw()
    }
    const unbind = mini
      ? () => {}
      : bindMapInput(c, {
          controls: props.planner ? 'planner' : 'road',
          zoom: s.zoom,
          pan(dx, dy) {
            if (!s.v) return
            s.edited = true
            s.v.x -= dx / s.v.k
            s.v.y += dy / s.v.k
            s.redraw()
          },
          tap: (x, y) => s.tapAt?.(x, y),
        })
    const ro = new ResizeObserver(resize)
    ro.observe(box)
    resize()
    s.redraw()
    prepare()
      .then(() => {
        if (!dead) {
          set('')
          s.redraw()
        }
      })
      .catch(() => !dead && set('Map unavailable'))
    return () => {
      dead = true
      ro.disconnect()
      cancelAnimationFrame(s.frame)
      s.frame = 0
      unbind()
    }
  }, [retry, props.planner])
  useEffect(() => {
    const s = state.current
    if (s.key !== focusKey) {
      const preserve = !mini && props.planKey && props.planKey === s.planKey && s.edited
      s.key = focusKey
      s.planKey = props.planKey
      if (s.w && !preserve) s.reset(!mini ? initialView : null)
    }
    s.redraw?.()
  }, [
    focusKey,
    dark,
    props.route,
    props.comparison,
    props.selected,
    props.district,
    props.boundaries,
    props.exploreZoom,
    props.fix?.id,
    props.approach?.v,
    props.approach?.edge,
    props.markers?.length > 60
      ? props.markers
      : props.markers?.map((p) => [p.id, p.x, p.y, p.num, p.light].join('/')).join('|'),
  ])
  useEffect(() => {
    const s = state.current
    if (position && s.v && props.follow && !mini) {
      const k = clamp(s.v.k, 0.025, 0.7)
      if (s.v.k !== k || Math.hypot(position.x - s.v.x, position.y - s.v.y) * k > Math.min(s.w, s.h) * 0.25) {
        s.v = { x: position.x, y: position.y, k }
        s.redraw()
      }
    }
    s.car?.()
  }, [position, props.follow])
  const s = state.current
  s.tapAt = (x, y) => {
    if (mini || !s.v) return false
    if (props.dropping) {
      onDrop(...view(s.w, s.h, s.v).rev(x, y))
      return true
    }
    const hit = s.hits?.find((h) => {
      let b = h.box
      return Math.hypot(x - h.x, y - h.y) < 17 || (b && x > b.x && x < b.x + b.w && y > b.y && y < b.y + 26)
    })
    if (hit) {
      if (hit.m.region && !hit.m.mixed && props.onDistrict) {
        props.onDistrict(hit.m.region)
      } else if (hit.count > 1 && hit.m.id !== props.selected && !hit.m.num && s.v.k < 1.35) {
        s.v.x = hit.m.x
        s.v.y = hit.m.y
        s.zoom(hit.m.countHere ? 4 : 2.1)
      } else onPick?.(hit.m)
    }
    return !!hit
  }
  return (
    <div
      ref={root}
      className={
        'geo ' + (mini ? 'mini ' : '') + (preview ? 'previewGeo ' : '') + (props.dropping ? 'dropping' : '')
      }
    >
      <canvas
        ref={canvas}
        aria-label="Sri Lanka road map"
        tabIndex={mini ? -1 : 0}
        onKeyDown={(e) => {
          if (mini || !s.v) return
          if (e.key === 'Enter' && props.dropping) {
            onDrop(s.v.x, s.v.y)
            return
          }
          if ('+-=rR'.includes(e.key)) {
            e.preventDefault()
            if (e.key.toLowerCase() === 'r') s.reset()
            else s.zoom(e.key === '-' ? 0.8 : 1.25)
            return
          }
          if (!e.key.startsWith('Arrow')) return
          s.edited = true
          e.preventDefault()
          s.v.x += (((e.key === 'ArrowRight') - (e.key === 'ArrowLeft')) * 14) / s.v.k
          s.v.y += (((e.key === 'ArrowUp') - (e.key === 'ArrowDown')) * 14) / s.v.k
          s.redraw()
        }}
      />
      {position && (
        <div className={'mapcar ' + (props.walk ? 'walker' : '')} ref={car}>
          <i />
        </div>
      )}
      {!mini && (
        <>
          <div className="mapkeys">
            <span>
              N<Compass size={19} />
            </span>
            <button aria-label="Zoom map in" onClick={() => s.zoom(1.6)}>
              <Plus />
            </button>
            <button aria-label="Zoom map out" onClick={() => s.zoom(0.63)}>
              <Minus />
            </button>
            <button aria-label="Fit map" onClick={() => s.reset()}>
              <Scan />
            </button>
          </div>
          <span className="bar-scale" />
          <a className="osm" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
            © OpenStreetMap contributors
          </a>
        </>
      )}
      {status && (
        <div className="waitmap">
          {status}
          {status.includes('unavailable') && (
            <button
              onClick={() => {
                set('Loading roads…')
                bump(retry + 1)
              }}
            >
              Retry
            </button>
          )}
        </div>
      )}
    </div>
  )
}
// Paint once per visible card. The map and thumbnails share the same local road data.
export async function drawCard(canvas, p) {
  await prepare()
  if (!canvas.isConnected) return
  const c = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height
  paintBase(c, w, h, { x: p.x, y: p.y, k: w / (p.kind ? 900 : 3200) }, true, true)
  dot(c, w / 2, h / 2, Math.min(w * 0.053, 12), '#ffd271', '#063844', 3)
  dot(c, w / 2, h / 2, 3, '#073643', '#073643', 0)
}

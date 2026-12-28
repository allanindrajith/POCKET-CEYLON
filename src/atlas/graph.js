// OSM offline graph, built from connected road nodes. All positions use 1e-5 degrees.
export function network(buf) {
  const length = new DataView(buf).getUint32(0, true)
  const { n, count, size, date, bans } = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, length)))
  const data = new Uint8Array(buf, 4 + length)
  let pos = 0
  function next() {
    let x = 0,
      s = 0,
      c
    do {
      c = data[pos++]
      x |= (c & 127) << s
      s += 7
    } while (c & 128)
    return x
  }
  function delta() {
    let x = next()
    return (x >>> 1) ^ -(x & 1)
  }
  const I = (n) => new Int32Array(n),
    F = (n) => new Float64Array(n),
    U = (n) => new Uint8Array(n)
  const from = I(count),
    to = I(count),
    link = I(count * 2),
    first = I(n).fill(-1),
    X = I(n),
    Y = I(n),
    mode = U(count),
    speed = U(count),
    lengths = new Float32Array(count),
    start = I(count + 1),
    xy = I(size * 2)
  const turn = U(n),
    forbidden = new Set()
  for (const [v, a, b] of bans) {
    turn[v] = 1
    forbidden.add(a * count + b)
  }
  let prev = 0,
    cx = 0,
    cy = 0,
    k = 0
  for (let e = 0; e < count; e++) {
    const a = (prev += delta()),
      b = (prev += delta())
    from[e] = a
    to[e] = b
    link[e * 2] = first[a]
    first[a] = e * 2
    link[e * 2 + 1] = first[b]
    first[b] = e * 2 + 1
    mode[e] = data[pos++]
    speed[e] = data[pos++]
    const m = next()
    start[e] = k
    let dist = 0
    for (let j = 0; j < m; j++) {
      let dx = delta(),
        dy = delta()
      xy[k++] = cx += dx
      xy[k++] = cy += dy
      if (!j) {
        X[a] = cx
        Y[a] = cy
      } else dist += Math.sqrt(dx * dx * 1.102724 ** 2 + dy * dy * 1.106345 ** 2)
    }
    X[b] = cx
    Y[b] = cy
    lengths[e] = Math.max(0.3, dist)
  }
  start[count] = k
  if (pos !== data.length || k !== size * 2) throw Error('Incomplete road data')
  const adjacent = (h) => (h & 1 ? from[h >> 1] : to[h >> 1])
  const allowed = (h, walk, rev, avoid) => {
    const m = mode[h >> 1]
    return walk ? m & 4 : avoid && m & 8 ? 0 : m & (1 << ((h & 1) ^ rev))
  }
  const stack = I(n),
    origin = from[mode.findIndex((m) => m >> 4 === 1 && (m & 3) === 3)]
  function reach(root, walk, rev) {
    const seen = U(n)
    let l = 1
    stack[0] = root
    seen[root] = 1
    while (l) {
      let v = stack[--l]
      for (let h = first[v]; h >= 0; h = link[h]) {
        const u = adjacent(h)
        if (!seen[u] && allowed(h, walk, rev, false)) {
          seen[u] = 1
          stack[l++] = u
        }
      }
    }
    return seen
  }
  const car = reach(origin, false, 0),
    back = reach(origin, false, 1),
    foot = reach(origin, true, 0)
  const grid = new Map()
  for (let i = 0; i < n; i++) {
    let m = 0
    for (let h = first[i]; h >= 0; h = link[h]) {
      let f = mode[h >> 1]
      if (f >> 4) m |= f & 7
    }
    car[i] = car[i] && back[i] && m & 3 ? 1 : 0
    foot[i] = foot[i] && m & 4 ? 1 : 0
    if (!car[i] && !foot[i]) continue
    let cell = Math.floor(X[i] / 500) * 4096 + Math.floor(Y[i] / 500)
    if (!grid.has(cell)) grid.set(cell, [])
    grid.get(cell).push(i)
  }
  function snap(p, walk, lim = 650) {
    let best = lim,
      v = -1,
      x = p.entry?.[0] ?? p.x,
      y = p.entry?.[1] ?? p.y
    for (let a = Math.floor((x - lim) / 500); a <= Math.floor((x + lim) / 500); a++)
      for (let b = Math.floor((y - lim) / 500); b <= Math.floor((y + lim) / 500); b++) {
        const group = grid.get(a * 4096 + b)
        if (!group) continue
        for (let i of group) {
          if (!(walk ? foot[i] : car[i])) continue
          const d = Math.hypot((X[i] - x) * 1.103, (Y[i] - y) * 1.106)
          if (d < best) {
            best = d
            v = i
          }
        }
      }
    return v < 0 ? null : { v, gap: Math.round(best), x: X[v], y: Y[v] }
  }
  const cost = F(n),
    via = I(n),
    heapV = I(n * 2),
    heapD = F(n * 2)
  const sec = (e, w) => (lengths[e] * 3.6) / (w ? (mode[e] >> 4 === 10 ? 2.5 : 4.4) : speed[e])
  function run(s, end, walk, rev, avoid, targets, ceiling = Infinity, entryEdge = -1) {
    cost.fill(Infinity)
    cost[s] = 0
    via[s] = entryEdge < 0 ? -1 : 2 * entryEdge
    let hsize = 1
    heapV[1] = s
    heapD[1] = 0
    while (hsize > 0) {
      let u = heapV[1],
        d = heapD[1],
        last = heapD[hsize],
        lv = heapV[hsize--],
        k = 1
      while (k * 2 <= hsize) {
        let j = k * 2
        if (j < hsize && heapD[j + 1] < heapD[j]) j++
        if (heapD[j] >= last) break
        heapV[k] = heapV[j]
        heapD[k] = heapD[j]
        k = j
      }
      heapV[k] = lv
      heapD[k] = last
      if (d > ceiling) break
      if (d > cost[u]) continue
      if (u === end) break
      if (targets && targets.delete(u) && !targets.size) break
      for (let h = first[u]; h >= 0; h = link[h]) {
        const e = h >> 1
        if (!allowed(h, walk, rev, avoid)) continue
        if (
          !walk &&
          turn[u] &&
          via[u] >= 0 &&
          forbidden.has(rev ? e * count + (via[u] >> 1) : (via[u] >> 1) * count + e)
        )
          continue
        const v = adjacent(h),
          nd = d + sec(e, walk)
        if (nd >= cost[v]) continue
        cost[v] = nd
        via[v] = h
        let q = ++hsize
        while (q > 1 && heapD[q >> 1] > nd) {
          heapV[q] = heapV[q >> 1]
          heapD[q] = heapD[q >> 1]
          q >>= 1
        }
        heapV[q] = v
        heapD[q] = nd
      }
    }
    return cost
  }
  function path(a, b, walk, avoid) {
    let v = b.v
    run(a.v, v, walk, 0, avoid)
    if (!Number.isFinite(cost[v]))
      throw Error('No connected route under these settings. Try a different entrance or allow tolls.')
    const edges = [],
      points = [[a.x, a.y, 0, 0]]
    while (v !== a.v) {
      let h = via[v]
      edges.push(h)
      v = adjacent(h ^ 1)
    }
    let meters = 0,
      seconds = 0,
      steps = false,
      toll = false
    for (const h of edges.reverse()) {
      const e = h >> 1,
        dir = h & 1 ? -2 : 2,
        lo = start[e],
        hi = start[e + 1] - 2,
        carTime = sec(e, walk)
      if (mode[e] & 8) toll = true
      if (mode[e] >> 4 === 10) steps = true
      for (let i = (dir > 0 ? lo : hi) + dir; i >= lo && i <= hi; i += dir) {
        let m = Math.hypot((xy[i] - xy[i - dir]) * 1.102724, (xy[i + 1] - xy[i + 1 - dir]) * 1.106345)
        meters += m
        seconds += (carTime * m) / lengths[e]
        points.push([xy[i], xy[i + 1], meters, seconds])
      }
    }
    return {
      a,
      b,
      points,
      meters,
      seconds,
      steps,
      toll,
      firstEdge: edges.length ? edges[0] >> 1 : undefined,
      lastEdge: edges.length ? edges.at(-1) >> 1 : undefined,
    }
  }
  // Project custom origins onto directed non-motorway edges, preserving the supplied point.
  function projections(p, walk) {
    const x = p.x,
      y = p.y,
      limit = walk ? 130 : 210,
      rows = []
    for (let e = 0; e < count; e++) {
      const m = mode[e],
        cls = m >> 4
      if (!cls || m & 8 || (walk ? !(m & 4) || !foot[from[e]] : !(m & 3) || !car[from[e]] || !car[to[e]]))
        continue
      const reach = lengths[e] + limit
      if (Math.abs(X[from[e]] - x) > reach || Math.abs(Y[from[e]] - y) > reach) continue
      let tr = 0,
        best = null
      for (let j = start[e]; j < start[e + 1] - 2; j += 2) {
        const u = xy[j],
          v = xy[j + 1],
          dx = xy[j + 2] - u,
          dy = xy[j + 3] - v
        const t = Math.max(0, Math.min(1, ((x - u) * dx + (y - v) * dy) / (dx * dx + dy * dy || 1)))
        const px = u + dx * t,
          py = v + dy * t,
          gap = Math.hypot((x - px) * 1.103, (y - py) * 1.106)
        const d = Math.hypot(dx * 1.102724, dy * 1.106345)
        if (gap <= limit && (!best || gap < best.raw)) {
          const at = tr + t * d
          best = {
            v: at < lengths[e] / 2 ? from[e] : to[e],
            x: px,
            y: py,
            gap: Math.round(gap),
            raw: gap,
            edge: e,
            at,
            j,
            cls,
          }
        }
        tr += d
      }
      if (best) rows.push(best)
    }
    rows.sort((a, b) => a.raw - b.raw)
    const options = []
    for (const rec of rows)
      if (!options.some((q) => Math.hypot(q.x - rec.x, q.y - rec.y) < 5)) {
        options.push(rec)
        if (options.length >= 3) break
      }
    const match = p.edge != null ? rows.find((q) => q.edge === p.edge) : options[0]
    return {
      match: match || null,
      options,
      ambiguous:
        !!match && (match.raw > 35 || options.some((q) => q.edge !== match.edge && q.raw < match.raw + 16)),
      nearby: match || snap(p, walk, 2000),
    }
  }
  function attachments(q, depart, walk) {
    if (q.edge == null) return [{ v: q.v, points: [[q.x, q.y]], e: -1 }]
    const e = q.edge,
      res = []
    for (const dir of [0, 1]) {
      const v = dir ? to[e] : from[e]
      const pts = [[q.x, q.y]]
      if (dir) {
        for (let j = q.j + 2; j < start[e + 1]; j += 2) pts.push([xy[j], xy[j + 1]])
      } else {
        for (let j = q.j; j >= start[e]; j -= 2) pts.push([xy[j], xy[j + 1]])
      }
      let atEnd = (dir ? lengths[e] - q.at : q.at) < 0.001
      if (atEnd || allowed(2 * e + (depart ? 1 - dir : dir), walk, 0, false))
        res.push({ v, points: depart ? pts : pts.reverse(), e: atEnd ? -1 : e })
    }
    return res
  }
  function joinedPath(a, b, walk, avoid) {
    if (a.edge == null && b.edge == null) return path(a, b, walk, avoid)
    let best
    function build(parts, leg = {}) {
      let meters = 0,
        seconds = 0,
        pts = []
      for (const [list, e] of parts) {
        for (const [i, p] of list.entries()) {
          if (!pts.length) {
            pts.push([p[0], p[1], 0, 0])
            continue
          }
          const last = pts.at(-1)
          const d = Math.hypot((p[0] - last[0]) * 1.102724, (p[1] - last[1]) * 1.106345)
          if (d < 1e-6) continue
          meters += d
          seconds += e === -1 ? p[3] - list[i - 1][3] : (d * sec(e, walk)) / lengths[e]
          pts.push([p[0], p[1], meters, seconds])
        }
      }
      if (!best || seconds < best.seconds)
        best = {
          a,
          b,
          points: pts,
          seconds,
          meters,
          steps: !!leg.steps || parts.some(([, e]) => e >= 0 && mode[e] >> 4 === 10),
          toll: !!leg.toll,
        }
    }
    if (a.edge != null && a.edge === b.edge && allowed(a.edge * 2 + (a.at > b.at ? 1 : 0), walk, 0, avoid)) {
      const [u, v] = a.at > b.at ? [b, a] : [a, b],
        list = [[u.x, u.y]]
      for (let j = u.j + 2; j <= v.j; j += 2) list.push([xy[j], xy[j + 1]])
      list.push([v.x, v.y])
      build([[u === b ? list.reverse() : list, a.edge]])
      if (best) return best
    }
    for (const u of attachments(a, true, walk))
      for (const v of attachments(b, false, walk)) {
        const node = (q) => ({ v: q.v, x: X[q.v], y: Y[q.v], gap: 0 })
        let mid
        try {
          mid = path(node(u), node(v), walk, avoid)
        } catch {
          continue
        }
        if (
          !walk &&
          ((u.e >= 0 && forbidden.has(u.e * count + (mid.firstEdge ?? v.e))) ||
            (v.e >= 0 && forbidden.has((mid.lastEdge ?? u.e) * count + v.e)))
        )
          continue
        build(
          [
            [u.points, u.e],
            [mid.points, -1],
            [v.points, v.e],
          ],
          mid,
        )
      }
    if (!best) throw Error('Check the access road or choose another entrance.')
    return best
  }

  function route({ stops, walk = false, avoid = false }) {
    const snaps = stops.map((p) => {
      const s = p.custom || p.streetRef ? projections(p, walk).match : snap(p, walk, walk ? 270 : 650)
      if (!s || p.island)
        throw Error(
          (p.name || 'This point') +
            ' has no confirmed mainland connection nearby. Pick a reachable public entrance. Island transfers are separate.',
        )
      return s
    })
    if (stops.length === 2 && Math.hypot(snaps[0].x - snaps[1].x, snaps[0].y - snaps[1].y) < 0.0001)
      throw Error('Choose different start and end points.')
    return {
      date,
      provider: 'Pocket Ceylon · OpenStreetMap',
      calculatedAt: Date.now(),
      mode: walk ? 'foot' : 'car',
      via: stops.map((p) => p.id),
      legs: snaps.slice(1).map((b, i) => joinedPath(snaps[i], b, walk, avoid)),
    }
  }
  function suggest({ route, walk = false, avoid = false, pool }) {
    let found = []
    for (let i = 0; i < route.legs.length; i++) {
      const leg = route.legs[i]
      const list = pool
        .filter((p) => p.leg === i)
        .map((p) => ({ ...p, s: snap(p, walk, walk ? 270 : 650) }))
        .filter((p) => p.s && !p.island)
      if (!list.length) continue
      const targets = () => new Set(list.map((p) => p.s.v))
      // A projected origin may have two legal exits. Include the cost to each before ranking.
      const reachCosts = (point, rev, key) => {
        for (const p of list) p[key] = Infinity
        for (const branch of attachments(point, !rev, walk)) {
          const partial =
            branch.e < 0
              ? 0
              : ((branch.v === from[branch.e] ? point.at : lengths[branch.e] - point.at) /
                  lengths[branch.e]) *
                sec(branch.e, walk)
          run(branch.v, -1, walk, rev, avoid, targets(), Infinity, branch.e)
          for (const p of list) p[key] = Math.min(p[key], Math.max(0, partial) + cost[p.s.v])
        }
      }
      reachCosts(leg.a, 0, 'there')
      reachCosts(leg.b, 1, 'onward')
      for (let p of list) {
        let t = p.there + p.onward - leg.seconds
        if (!Number.isFinite(t) || t < -1) continue
        found.push({
          id: p.id,
          leg: i,
          along: p.along,
          gap: p.s.gap,
          reach: p.there,
          extra: Math.max(0, t),
          car: p.s,
          feature: p,
        })
      }
    }
    // Pedestrian trips use an undirected walk profile. Evaluate both directions
    // with a bounded local search, separate from the vehicle travel calculation.
    for (const item of found) {
      if (!walk && item.gap <= 125) {
        const a = snap(item.car, true, 32),
          b = snap(item.feature, true, 31)
        if (a && b) {
          const access = run(a.v, b.v, true, 0, false, null, 900)[b.v]
          if (access <= 900) item.walkingSeconds = 2 * (access + (a.gap + b.gap) / 1.05)
        }
      }
      delete item.feature
      delete item.car
    }
    const best = new Map()
    for (const r of found) if (!best.has(r.id) || r.extra < best.get(r.id).extra) best.set(r.id, r)
    return [...best.values()]
  }
  function approach({ p, walk = false }) {
    return projections(p, walk)
  }
  return { date, n, count, snap, approach, route, suggest, geometry: { xy, mode, start } }
}

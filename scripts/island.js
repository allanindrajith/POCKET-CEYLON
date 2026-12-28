import {
  sin,
  cos,
  exp,
  floor,
  sqrt,
  abs,
  max,
  min,
  clamp,
  smooth,
  n,
  fbm,
  range,
  choose,
  rnd,
  closest,
  tint,
  mix,
  blend,
  hypot,
  track,
} from '../src/world/math.js'
import { tri, box, blob, palm, house, lamp } from './carve.js'
import { landmarks } from './landmarks.js'
const coast = [
  [-3.38, -9.93],
  [-2.91, -10.34],
  [-2.15, -10.48],
  [-1.5, -10.35],
  [-1.0, -10.18],
  [-0.38, -9.62],
  [0.42, -8.63],
  [0.79, -7.9],
  [1.13, -7.62],
  [1.19, -7.04],
  [1.73, -6.6],
  [2.22, -5.7],
  [2.54, -5.57],
  [2.94, -4.88],
  [3, -4.1],
  [3.42, -3.65],
  [3.64, -3.18],
  [3.42, -3.15],
  [3.16, -3.61],
  [3.11, -3.24],
  [2.9, -2.94],
  [3.65, -2.67],
  [3.75, -2.01],
  [4.09, -1.5],
  [4.16, -0.84],
  [4.74, -0.43],
  [5.34, 0.27],
  [5.49, 1.1],
  [5.85, 1.98],
  [5.86, 2.47],
  [6.1, 3.13],
  [6.19, 4.39],
  [6.03, 4.66],
  [6, 5.58],
  [5.74, 6.11],
  [5.13, 6.63],
  [4.78, 6.77],
  [4.23, 7.47],
  [3.53, 7.94],
  [2.71, 8.04],
  [2.63, 8.36],
  [1.57, 8.75],
  [0.85, 9.34],
  [0.14, 9.38],
  [-0.95, 9.96],
  [-1.65, 9.94],
  [-2.47, 9.64],
  [-3.09, 9.27],
  [-3.72, 9.02],
  [-4.22, 8.27],
  [-4.77, 7.23],
  [-5.29, 5.72],
  [-5.4, 4.89],
  [-5.77, 4.16],
  [-5.62, 3.22],
  [-5.86, 1.83],
  [-5.87, 1.02],
  [-5.56, -0.26],
  [-5.7, -1.24],
  [-5.56, -2.59],
  [-5.12, -3.45],
  [-5.21, -3.79],
  [-5.01, -4.48],
  [-4.58, -5.08],
  [-4.47, -5.92],
  [-4.77, -6.38],
  [-4.16, -6.47],
  [-3.86, -7.05],
  [-3.62, -7.88],
  [-3.25, -8.27],
  [-2.54, -8.93],
  [-1.92, -9.18],
  [-1.34, -9.19],
  [-0.79, -9.03],
  [-1.32, -9.52],
  [-1.95, -9.66],
  [-2.28, -9.48],
  [-2.87, -9.55],
]
const islands = [
  [-3.32, -9.4, 0.21, 0.21],
  [-3.88, -9.22, 0.36, 0.27],
  [-4.45, -8.92, 0.28, 0.2],
  [-3, -9.05, 0.3, 0.2],
  [-5.08, -6.55, 0.53, 0.144],
  [-5.63, -6.78, 0.12, 0.11],
  [-6.07, -6.8, 0.1, 0.085],
  [-5.53, -3.23, 0.092, 0.5],
  [3.67, -4.49, 0.19, 0.24],
  [5.17, -0.3, 0.17, 0.12],
  [6.5, 4.2, 0.14, 0.11],
  [0.09, 9.85, 0.17, 0.15],
  [-4.52, 8.9, 0.15, 0.08],
]
const mountain = (x, y, a, b, w, d) => exp(-(((x - a) / w) ** 2 + ((y - b) / d) ** 2))
export function shore(x, y) {
  let s = closest(coast, x, y)
  for (const [cx, cy, a, b] of islands) s = max(s, (1 - hypot((x - cx) / a, (y - cy) / b)) * min(a, b))
  return s + 0.095 * fbm(x, y, 3.1) + 0.041 * fbm(x - 30, y - 9, 9.77) + 0.113 * n(x, y, 1.3)
}
// Blank areas are made by flattening building pads, instead of floating the models over hills.
const pads = [
  [-2.2, -9.95, 0.85, 0.54, 0.19],
  [2.18, -3.93, 0.8, 0.88, 0.25],
  [-2.68, -4.18, 1.12, 1.18, 0.42],
  [-0.25, -1.83, 1.32, 1.29, 0.52],
  [-0.25, -0.4, 0.73, 0.66, 0.48],
  [-1.15, 1.75, 1.44, 1.07, 0.76],
  [-4.21, 4.56, 1.04, 1.07, 0.32],
  [3.89, 6.14, 1.49, 0.84, 0.36],
  [-2.37, 8.53, 1.27, 0.88, 0.37],
  [2.32, -0.34, 0.18, 0.18, 1.9],
]
const ponds = [
  [-0.7, 2.78, 1.29, 0.48, 0.75],
  [-2.73, -2.36, 0.75, 0.48, 0.33],
  [1.1, -5.21, 0.37, 0.78, 0.27],
  [-2.88, -6.64, 0.37, 0.61, 0.29],
  [3.14, 6.78, 0.86, 0.46, 0.26],
  [4.63, 2.58, 0.38, 0.91, 0.34],
]
export function land(x, y, s = shore(x, y)) {
  const fine = n(x, y, 5.2),
    lump = fbm(x + 17, y, 1.2),
    rough = fbm(x, y, 2.3)
  let h = 0.43 + 0.15 * lump + 0.073 * fine + 0.09 * rough
  const hills =
    1.66 * mountain(x, y, 1.42, 1.9, 1.64, 2.28) +
    1.63 * mountain(x, y, -1.72, 4.04, 1.56, 1.8) +
    1.06 * mountain(x, y, -0.76, 5.93, 1.02, 0.86) +
    0.68 * mountain(x, y, 2.02, 4.91, 1.68, 1.2) +
    0.82 * mountain(x, y, 1.99, -0.16, 1.74, 1.43) +
    0.7 * mountain(x, y, -3.58, -0.19, 1.22, 1.73)
  h += hills * (0.81 + 0.18 * lump + 0.16 * rough + 0.05 * fine + 0.34 * (1 - abs(n(x, y, 1.42))))
  const gorge = hypot(x - 1.55, (y - 4.6) * 1.4)
  h = mix(h, 0.25 + 0.12 * lump, 1 - smooth(0.65, 1.34, gorge))
  let grass = blend(0x75ad3e, 0x27935b, n(x, y, 0.6) * 0.72 + 0.35)
  grass = blend(grass, 0xc3cd5a, 0.2 + lump * 0.39)
  grass = blend(grass, 0x527f61, smooth(1.45, 2.81, h) * 0.91)
  if (x > 1.49 && y > 4.8) grass = blend(grass, 0xd5ba5a, smooth(4.8, 6.55, y) * 0.84)
  let clear = 0
  for (let [xx, yy, w, d, ht] of pads) {
    const factor = 1 - smooth(0.86, 1.52, hypot((x - xx) / w, (y - yy) / d))
    if (factor > 0) {
      h = mix(h, ht, factor)
      clear = max(clear, factor)
    }
  }
  const t = x - 1.56,
    [, by, bh] = track(t)
  const dist = abs(y - by)
  if (abs(t) < 2.52) {
    const offset = 1 - smooth(1.82, 2.52, abs(t))
    const influence = (1 - smooth(0.18, 0.93, dist)) * offset
    if (abs(t) > 1.4) h = mix(h, bh - 0.09, influence * smooth(1.4, 1.94, abs(t)))
    const shelf = (1 - smooth(0.46, y > by ? 1.14 : 0.81, dist)) * (1 - smooth(1.84, 2.2, abs(t)))
    h = mix(h, min(h, bh - 0.105 - 1.06 * (1 - smooth(1.56, 1.86, abs(t)))), shelf)
    if (abs(t) > 1.71) h = mix(h, bh - 0.13, influence * smooth(1.71, 1.84, abs(t)))
    clear = max(clear, influence, shelf)
    if (dist < 0.13 && abs(t) > 1.82) grass = blend(grass, 0x997758, offset)
  }
  let water = false
  for (let [px, py, rx, ry, ph] of ponds) {
    const dist = hypot((x - px) / rx, (y - py) / ry) + fine * 0.11
    if (dist < 1.34) {
      h = mix(h, ph + 0.052, 1 - smooth(0.97, 1.34, dist))
      if (dist < 1) {
        h = ph
        grass = blend(0x228f94, 0x53c0ac, dist * 0.9 + 0.2 * rough)
        water = true
      }
    }
  }
  const river = abs(x - (1.74 + 0.33 * sin(y * 2.5) + 0.135 * sin(y * 5.9)))
  if (y > 3.44 && y < 6.17) {
    const w = (1 - smooth(0.1, 0.41, river)) * smooth(3.4, 3.97, y) * smooth(6.2, 5.74, y)
    h = mix(h, 0.19 + 0.23 * max(0, 4.1 - y), w)
    if (river < 0.12) {
      water = true
      grass = blend(grass, 0x4ac8d5, w)
    }
  }
  h = mix(0.11 + 0.024 * fine, h, smooth(0.19, 0.65, s))
  h *= smooth(-0.029, 0.1, s)
  grass = blend(0xffe8af, grass, smooth(0.17, 0.37, s + fine * 0.036))
  if (s < 0) h = 0
  return { h, c: tint(grass, 1 + fine * 0.05 + rough * 0.056), water, clear }
}
const safe = (x, y) => land(x, y).h
const treeColors = [
  0x105d38, 0x108052, 0x287038, 0x5ca62e, 0x439235, 0x33771d, 0x80b93c, 0x72af30, 0x207654, 0x5fa124,
]
export function create() {
  const step = 0.104,
    rows = [],
    cols = 133,
    trees = []
  for (let i = 0; i < 212; i++) {
    let row = []
    for (let j = 0; j < cols; j++) {
      let x = (j - 66 + range(-0.32, 0.32)) * step,
        y = (i - 106 + range(-0.32, 0.32)) * step
      const s = shore(x, y)
      if (s < -0.25) {
        row.push(null)
        continue
      }
      const v = land(x, y, s)
      row.push([[x, y, v.h], v.c, s, v.h])
    }
    rows.push(row)
  }
  function tile(a, b, c) {
    if (!a || !b || !c || max(a[2], b[2], c[2]) < 0.017) return
    const sand = (a[2] + b[2] + c[2]) / 3
    let color = blend(blend(a[1], b[1], 0.5), c[1], 0.33)
    if (sand < 0.055) color = 0xfff1cf
    if (sand > 0.43 && max(a[3], b[3], c[3]) - min(a[3], b[3], c[3]) > 0.163)
      color = blend(0x847a66, color, 0.32)
    tri(a[0], b[0], c[0], tint(color, range(0.954, 1.044)), 1, sand < 0.22 ? 0.72 : 0.15)
  }
  for (let i = 1; i < rows.length; i++)
    for (let j = 1; j < cols; j++) {
      const a = rows[i - 1][j - 1],
        b = rows[i - 1][j],
        c = rows[i][j],
        d = rows[i][j - 1]
      if (rnd() > 0.5) {
        tile(a, b, c)
        tile(a, c, d)
      } else {
        tile(a, b, d)
        tile(b, c, d)
      }
    }
  for (let i = 0; i < 4450; i++) {
    const x = range(-6.2, 6.3),
      y = range(-10.6, 10),
      s = shore(x, y)
    if (s < -0.47) continue
    const { h, water, clear } = land(x, y, s)
    const k = range(0.65, 1.32)
    if (s < 0.15) {
      if (rnd() < 0.26 || n(x - 5, y, 1.6) > 0.35) {
        const r = range(0.05, 0.19)
        blob(
          x,
          y,
          h - 0.035,
          r,
          r * 0.7,
          r * 0.87,
          choose([0x806553, 0xa68069, 0x826b5b, 0x574e47, 0xa19883]),
          5,
          0.25,
        )
      }
      continue
    }
    if (water || clear > 0.32 || s < 0.203 || (y > 5.39 && x > 1.3 && rnd() > 0.33)) continue
    if (s < 0.47 && rnd() < 0.45) {
      if (!trees.some(([a, b]) => hypot(x - a, y - b) < 0.36)) {
        palm(x, y, h - 0.03, 0.75 * k)
        trees.push([x, y])
      }
    } else if (h < 2.25 && rnd() < 0.52 + n(x, y, 1.12) * 0.28) {
      const w = range(0.096, 0.222) * k
      blob(x, y, h + w * 0.32, w, w * 0.96, w * 1.17, choose(treeColors), 5, 0.21, 0.13)
      if (rnd() < 0.38)
        blob(
          x + w * 0.79,
          y - 0.061,
          h + w * 0.51,
          w * 0.76,
          w * 0.86,
          w * 0.97,
          choose(treeColors),
          5,
          0.22,
          0.12,
        )
    } else if (rnd() < 0.072 && h < 1.15 && s > 0.54) {
      house(
        x,
        y,
        h - 0.065,
        0.28 * k,
        0.23 * k,
        0.22 * k,
        range(-0.9, 0.4),
        choose([0xda6a39, 0xe58837, 0xeee1bf, 0xc74721]),
      )
      if (rnd() > 0.37) lamp(x, y + 0.083, h + 0.116, 0.43)
    }
  }
  // Villages along the coastal roads and bright tea terraces in the hill country.
  for (const [cx, cy, r] of [
    [-3.5, 6.43, 0.65],
    [-2.36, 7.83, 0.7],
    [2.84, -2.16, 0.57],
    [-2.81, -1.19, 0.47],
    [-0.86, -6.57, 0.63],
    [4.88, 1.46, 0.58],
    [-4.64, 1.82, 0.52],
  ]) {
    for (let j = 0; j < 11; j++) {
      let x = cx + range(-r, r),
        y = cy + range(-r, r),
        h = safe(x, y)
      if (h < 0.23) continue
      house(x, y, h - 0.099, 0.32, 0.225, 0.25, range(0.1, 0.55), choose([0xd86a3c, 0xe89047, 0xb73819]))
      lamp(x, y, h + 0.116, 0.52)
    }
  }
  for (const [u, v] of [
    [-0.7, 5.47],
    [0.93, 3.27],
    [3.1, 2.79],
    [-2.11, 4.98],
  ]) {
    for (let a = 0; a < 6; a++)
      for (let j = 0; j < 13; j++) {
        const x = u + j * 0.089 - 0.56,
          y = v + a * 0.137 + 0.16 * sin(j * 0.28),
          z = safe(x, y)
        if (z < 0.68 || abs(y - track(x - 1.56)[1]) < 0.42) continue
        blob(x, y, z + 0.022, 0.074, 0.064, 0.085, a % 2 ? 0x93bd2d : 0x718e23, 4, 0.1)
      }
  }
  landmarks()
}

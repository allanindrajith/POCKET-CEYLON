import {
  tau,
  sin,
  cos,
  normal,
  track,
  range,
  rnd,
  choose,
  tint,
  abs,
  PI,
  mix,
  blend,
} from '../src/world/math.js'
import { tri, quad, ring, join, lid, lathe, cone, tube, box, blob, house, palm, lamp } from './carve.js'
const white = 0xfff9df,
  gold = 0xffba29,
  red = 0xbc341b,
  blue = 0x244755
function gopuram(x, y, z, scale, rot = 0) {
  const b = (u, v, h, w, d, l, c, taper = 1) =>
    box(
      x + (u * cos(rot) - v * sin(rot)) * scale,
      y + (u * sin(rot) + v * cos(rot)) * scale,
      z + h * scale,
      w * scale,
      d * scale,
      l * scale,
      c,
      rot,
      c,
      taper,
    )
  b(0, 0, 0, 1.04, 0.49, 0.38, 0xf0a743)
  b(0, 0.26, 0.01, 0.27, 0.035, 0.34, 0x66331c)
  for (let i = 0; i < 6; i++) {
    const width = 1.08 - i * 0.112,
      level = 0.35 + i * 0.205
    b(0, 0, level, width, 0.61 - i * 0.048, 0.054, 0xffcb46)
    b(0, 0, level + 0.06, width * 0.92, 0.52 - i * 0.046, 0.15, 0xcb7024, 0.88)
    b(0, 0, level + 0.07, 0.17, 0.558 - i * 0.046, 0.136, 0x934719)
    for (let j of [-1, -0.58, 0.58, 1]) {
      b(j * width * 0.37, 0, level + 0.035, 0.074, 0.6 - i * 0.048, 0.174, gold)
      b(j * width * 0.37, 0, level + 0.185, 0.095, 0.59 - i * 0.048, 0.039, white)
    }
    lamp(x, y + 0.24, z + (level + 0.1) * scale, 0.49)
  }
  b(0, 0, 1.56, 0.52, 0.34, 0.18, 0xff9b27, 0.53)
  for (let j = -2; j <= 2; j++)
    cone(x + 0.106 * j * scale, y, z + 1.73 * scale, 0.046 * scale, 0.002, 0.121 * scale, gold, 7)
}
function stupa(x, y, z, r) {
  const layers = [
    [0, 1.12],
    [0.09, 1.18, 0xe5d3ae],
    [0.15, 1.15, white],
    [0.19, 1.03, 0xbab5a3],
    [0.25, 1.06, white],
    [0.32, 1, white],
    [0.55, 0.96, white],
    [0.83, 0.84, white],
    [1.06, 0.66, white],
    [1.24, 0.38, white],
    [1.26, 0.22, white],
    [1.45, 0.22, 0xfff7cf],
    [1.52, 0.13, gold],
    [1.64, 0.13, gold],
    [2.09, 0.015, 0xffd146],
  ]
  lathe(
    x,
    y,
    z,
    layers.map(([h, w, k]) => [h * r, w * r, k]),
    24,
  )
  box(x, y, z + 1.26 * r, r * 0.45, r * 0.45, 0.22 * r, white)
  for (let i = 0; i < 16; i++)
    lamp(x + r * cos((i * tau) / 16), y + r * sin((i * tau) / 16), z + 0.33 * r, 0.66)
  for (let i of [-1, 1]) cone(x + i * r, y, z + 0.22 * r, 0.06 * r, 0.03 * r, 0.48 * r, gold)
}
function rock() {
  const cx = -0.25,
    cy = -1.83,
    base = 0.46
  const detail = Array.from({ length: 38 }, () => range(0.92, 1.05))
  let last
  for (const [h, r, k] of [
    [0, 1.25, 0x70432e],
    [0.33, 1.2, 0x835332],
    [0.67, 1.01, 0xbf6737],
    [0.84, 1.02, 0xb55b2b],
    [1.05, 0.956, 0xa64a2a],
    [1.56, 0.99, 0xc16a39],
    [1.9, 0.92, 0xe5934a],
    [2.06, 0.78, 0xeb994e],
    [2.08, 0.77, 0xa3683e],
  ]) {
    const edge = detail.map((val, i) => {
      const a = (i * tau) / detail.length,
        p = val * r * range(0.98, 1.02)
      return [
        cx + cos(a) * p * 1.11 + h * 0.042,
        cy + sin(a) * p * 0.82,
        base + h + range(-0.08, 0.08) * (h > 1.98 ? 0.2 : 1),
      ]
    })
    if (last)
      for (let i = 0; i < edge.length; i++) {
        const j = (i + 1) % edge.length
        quad(
          last[i],
          last[j],
          edge[j],
          edge[i],
          tint(k, (0.96 + Math.sin(i * 153.75) * 0.139) * range(0.81, 1.11)),
        )
      }
    last = edge
  }
  lid(last, 0x91a446)
  box(-0.25, cy, 2.53, 0.95, 0.71, 0.052, 0xb45b2e, 0, 0xc79964)
  for (let i = 0; i < 4; i++)
    box(-0.45, cy - 0.13, 2.57 + i * 0.052, 0.49 - 0.071 * i, 0.36 - i * 0.046, 0.053, 0xb85321, -0.12)
  for (let j of [-1, 1]) box(-0.05, cy + j * 0.18, 2.59, 0.46, 0.057, 0.116, 0xb65023)
  for (let a of [0, 0.8, 2.47, 4.57, 5.84]) {
    const x = -0.2 + 0.75 * cos(a),
      y = cy + 0.48 * sin(a)
    tube([x, y, 2.52], [x, y, 2.73], 0.029, 0.022, 0x76442c)
    blob(x, y, 2.76, 0.116, 0.116, 0.095, 0x537825)
  }
  for (let j = 0; j < 44; j++) {
    const ang = j * 2.4,
      r = range(1.03, 1.31)
    blob(
      cx + r * 1.05 * cos(ang),
      cy + r * 0.84 * sin(ang),
      range(0.43, 0.78),
      0.214,
      0.18,
      0.239,
      choose([0x316628, 0x548322, 0x648f39, 0x9f6844]),
      6,
      0.24,
    )
  }
  for (let j = -1; j <= 1; j += 2) {
    box(cx + j * 0.41, -0.15, 0.451, 0.37, 0.52, 0.054, 0x4ba89c)
    box(cx + j * 0.41, 0.37, 0.443, 0.39, 0.27, 0.048, 0x4ba89c)
  }
  box(cx, -0.13, 0.46, 0.19, 1.62, 0.052, 0xe7b478)
}
function colombo() {
  const x = -4.32,
    y = 4.29,
    z = 0.31
  for (let i = 0; i < 29; i++) {
    const dx = range(-0.91, 0.93),
      dy = range(-0.79, 0.8)
    if (abs(dx) < 0.39 && abs(dy) < 0.51) continue
    const h = range(0.35, 1.47),
      w = range(0.195, 0.375)
    const c = choose([0x80adbc, 0xefeee0, 0x4a808f, 0xc8e4e5])
    box(x + dx, y + dy, z - 0.07, w, w, h, c, 0, white)
    for (let j = 0.18; j < h - 0.1; j += 0.136) {
      box(x + dx, y + dy, z + j, w * 1.017, w * 1.017, 0.058, 0x42819a)
      if (rnd() > 0.61) lamp(x + dx, y + dy + w * 0.51, z + j + 0.027, 0.45)
    }
  }
  const emerald = 0x1eab88
  lathe(
    x,
    y,
    z,
    [
      [0, 0.25],
      [0.29, 0.098, emerald],
      [1.67, 0.086, emerald],
      [1.73, 0.124, 0x076149],
      [1.86, 0.153, emerald],
      [1.9, 0.176, 0xd3277a],
      [2.06, 0.314, 0xfa3082],
      [2.27, 0.273, 0xc61778],
      [2.37, 0.171, 0xff94bc],
      [2.39, 0.123, white],
      [2.46, 0.092, gold],
      [2.5, 0.042, gold],
      [2.97, 0.008, 0xf7f4e2],
    ],
    16,
  )
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    const pattern = (d, h, t) => [x + d * cos(t), y + d * sin(t), z + h]
    tri(
      pattern(0.192, 1.924, a - 0.26),
      pattern(0.307, 2.12, a + 0.12),
      pattern(0.18, 1.936, a + 0.26),
      i % 2 ? 0xff75ba : 0xf84380,
      1,
      0.77,
    )
    lamp(x + 0.287 * cos(a), y + 0.287 * sin(a), z + 2.198, 1)
  }
  lamp(x, y, z + 2.97, 0.88)
}
function kandy() {
  const x = -1.33,
    y = 1.63,
    z = 0.748
  box(x, y, z - 0.06, 2.05, 0.95, 0.124, 0xf5dfb5)
  house(x + 0.21, y - 0.17, z + 0.04, 1.32, 0.72, 0.55, 0.024, 0xba4a1c)
  house(x + 0.21, y - 0.15, z + 0.63, 1.19, 0.54, 0.165, 0.024, 0xd35924)
  for (let i = -2; i < 4; i++) {
    box(x + 0.26 * i, y + 0.21, z + 0.2, 0.054, 0.071, 0.387, 0xfee8ae)
    lamp(x + 0.26 * i + 0.09, y + 0.211, z + 0.37, 0.54)
  }
  const a = x - 0.51,
    b = y + 0.23
  lathe(
    a,
    b,
    z,
    [
      [0, 0.4],
      [0.22, 0.416, white],
      [0.242, 0.43, 0xe7b16e],
      [0.315, 0.376, white],
      [0.346, 0.401, 0xfbf3de],
      [0.49, 0.399, white],
      [0.53, 0.44, 0xf5deb2],
      [0.84, 0.311, 0x864a2b],
      [0.87, 0.52, red],
      [0.95, 0.39, 0xbe3912],
      [1.13, 0.19, 0xe55e1c],
      [1.32, 0.029, red],
      [1.45, 0.014, gold],
    ],
    8,
    1,
    0.24,
  )
  for (let i = 0; i < 8; i++) {
    const t = 0.24 + (i * tau) / 8
    cone(a + 0.348 * cos(t), b + 0.348 * sin(t), z + 0.52, 0.04, 0.033, 0.34, white)
    lamp(a + 0.366 * cos(t + 0.32), b + 0.366 * sin(t + 0.32), z + 0.667, 0.48)
  }
  for (let j = -6; j < 8; j++) {
    const t = j * 0.149
    box(x + t, y + 0.73 - 0.08 * t * t, 0.777, 0.144, 0.081, 0.126, white)
    cone(x + t, y + 0.73 - 0.08 * t * t, 0.901, 0.062, 0, 0.074, white, 5)
  }
}
function bridge() {
  // The rail and every individual arch follow the same curved centreline as the train.
  const point = (t, d, h) => {
    const [x, y, z] = track(t),
      a = Math.atan(0.24 - 0.312 * t)
    return [x - d * sin(a), y + d * cos(a), z + h]
  }
  function slice(l, r, a, b, c, k) {
    const P = (t, side, h) => point(t, side * 0.169, h)
    for (const s of [-1, 1]) {
      const f = [P(l, s, a), P(r, s, b), P(r, s, c), P(l, s, c)]
      if (s === 1) f.reverse()
      quad(...f, k, 1, 0.2)
    }
    if (a < -0.38 && a === b) {
      for (const [u, level] of [
        [l, a],
        [r, b],
      ])
        quad(P(u, -1, level), P(u, 1, level), P(u, 1, c), P(u, -1, c), 0x8a553b)
    }
    quad(P(l, -1, c), P(r, -1, c), P(r, 1, c), P(l, 1, c), 0xd8ae79)
    quad(P(l, 1, a), P(r, 1, b), P(r, -1, b), P(l, -1, a), 0x573f30)
  }
  for (let i = 0; i <= 9; i++) {
    const t = -1.8 + i * 0.4
    slice(t - 0.043, t + 0.043, -1.45, -1.45, -0.118, 0xbd8553)
    slice(t - 0.059, t + 0.059, -0.48, -0.48, -0.39, 0xd2a471)
    if (i === 9) break
    for (let j = 0; j < 8; j++) {
      const u = (j * PI) / 8,
        v = ((j + 1) * PI) / 8
      slice(
        t + 0.2 - 0.157 * cos(u),
        t + 0.2 - 0.157 * cos(v),
        -0.476 + 0.23 * sin(u),
        -0.476 + 0.23 * sin(v),
        -0.101,
        j % 2 ? 0xd4a56d : 0xe1b277,
      )
    }
  }
  for (let j = 0; j < 56; j++) {
    const t = -2.16 + j * 0.077
    slice(t, t + 0.077, -0.129, -0.129, -0.057, 0x88472e)
    for (const s of [-0.094, 0.094])
      tube(point(t, s, -0.05), point(t + 0.08, s, -0.05), 0.019, 0.019, 0x33332d, 5)
    if (!(j % 6)) lamp(...point(t, 0.18, -0.09), 0.54)
  }
}
function fort() {
  const x = -2.45,
    y = 8.47
  box(x, y, 0.17, 2.12, 1.1, 0.238, 0x997352, 0.16, 0xc8b97a)
  for (let j = 0; j < 6; j++)
    house(
      x - 1 + j * 0.35,
      y - 0.33 + j * 0.048,
      0.39,
      0.31,
      0.36,
      0.246,
      0.13,
      j % 2 ? 0xe16725 : 0xbb5124,
    )
  house(x + 0.38, y + 0.25, 0.39, 0.73, 0.418, 0.289, 0.06)
  lathe(
    x - 0.34,
    y + 0.24,
    0.33,
    [
      [0, 0.313],
      [0.09, 0.32, 0x988465],
      [0.14, 0.268, white],
      [1.33, 0.189, white],
      [1.39, 0.281, white],
      [1.48, 0.272, 0x364039],
      [1.51, 0.193, white],
      [1.76, 0.181, 0x1a4e5b],
      [1.78, 0.202, 0x3f4747],
      [1.94, 0.112, white],
      [1.98, 0.018, white],
      [2.107, 0.011, 0x283b40],
    ],
    18,
  )
  for (let j = 0; j < 9; j++) {
    const a = (j * tau) / 9
    cone(x - 0.34 + 0.182 * cos(a), y + 0.24 + 0.182 * sin(a), 1.835, 0.016, 0.016, 0.25, 0xe5d8b6, 5)
  }
  for (let j = 0; j < 3; j++)
    box(x - 0.34, y + 0.486 - j * 0.028, 0.67 + j * 0.39, 0.067, 0.04, 0.122, 0x2e3a47)
  lamp(x - 0.34, y + 0.254, 1.973, 2.34)
  palm(x + 0.91, y + 0.26, 0.39, 0.9)
  palm(x - 0.97, y + 0.12, 0.39, 0.73)
}
function stations() {
  for (const s of [-1, 1]) {
    const t = s * 1.994
    const [x, y, h] = track(t)
    const a = Math.atan(0.24 - 0.312 * t)
    box(x, y, h - 1.48, 0.52, 0.68, 1.31, 0x986343, a)
    box(x, y, h - 0.181, 0.68, 0.89, 0.134, 0xb08757, a, 0xd4ad7d)
    house(x + 0.314 * sin(a), y - 0.314 * cos(a), h - 0.06, 0.64, 0.241, 0.303, a, 0xc74921)
  }
}
function elephant(x, y, z, s, flip) {
  const c = choose([0x777d82, 0x766967, 0x9d8a7b])
  const p = (u, v, h) => [x + u * s * flip, y + v * s, z + h * s]
  const b = (u, v, h, w, d, height, k = c) => blob(...p(u, v, h), w * s, d * s, height * s, k, 9, 0.064)
  const t = (a, l, r, R, k) => tube(p(...a), p(...l), r * s, R * s, k, 8)
  for (let i of [-1, 1])
    for (let j of [-1, 1]) t([i * 0.268, j * 0.157, 0.01], [i * 0.225, j * 0.163, 0.57], 0.089, 0.126, c)
  b(0, 0, 0.576, 0.49, 0.3, 0.37)
  b(0.411, 0, 0.667, 0.307, 0.293, 0.297, c)
  for (let f of [-1, 1]) {
    b(0.29, f * 0.248, 0.65, 0.159, 0.095, 0.254, tint(c, 0.88))
    b(0.598, f * 0.196, 0.694, 0.031, 0.033, 0.029, 0x222b31)
  }
  t([0.584, 0, 0.69], [0.762, 0, 0.321], 0.137, 0.068, c)
  t([0.762, 0, 0.33], [0.796, -0.054, 0.116], 0.069, 0.044, c)
  t([0.796, -0.054, 0.116], [0.933, -0.1, 0.16], 0.05, 0.038, c)
  t([-0.443, 0, 0.61], [-0.554, 0, 0.255], 0.023, 0.016, c)
}
export function landmarks() {
  gopuram(-2.18, -9.86, 0.174, 0.99, 0.1)
  box(-2.19, -9.87, 0.13, 1.54, 0.709, 0.09, 0xeea659, 0.1)
  house(-2.91, -9.93, 0.132, 0.46, 0.41, 0.35, 0.2, 0xbc4a19)
  stupa(-2.73, -4.33, 0.395, 0.807)
  stupa(-3.62, -3.9, 0.36, 0.27)
  house(-1.91, -4, 0.39, 0.43, 0.42, 0.33, 0.45)
  gopuram(2.13, -3.95, 0.23, 0.731, -0.33)
  palm(2.57, -3.58, 0.225, 1.02)
  palm(1.61, -4.15, 0.254, 0.815)
  rock()
  colombo()
  kandy()
  bridge()
  stations()
  fort()
  elephant(3.74, 5.95, 0.35, 1.19, -1)
  elephant(4.37, 6.43, 0.328, 0.65, -1)
  for (let i = 0; i < 4; i++) {
    const x = 3.13 + i * 0.39
    blob(x, 5.58, 0.35, 0.32, 0.34, 0.27, 0x94815a)
  }
}

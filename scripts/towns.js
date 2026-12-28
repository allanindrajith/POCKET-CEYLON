import { tri, quad, ring, join, lid, lathe, cone, tube, box, blob, house, palm, lamp } from './carve.js'
import { sin, cos, PI, tau, rnd, choose, range, tint } from '../src/world/math.js'
const cream = 0xfff6da,
  red = 0xdc4730,
  ink = 0x174855,
  gold = 0xffbd3d,
  leaf = 0x67ae44,
  sand = 0xffdb8c,
  water = 0x28bdbe
const tree = (x, y, z, h = 0.5) => {
  cone(x, y, z, 0.035, 0.02, h * 0.8, 0x714c31, 5)
  blob(x, y, z + h * 0.7, h * 0.34, h * 0.34, h * 0.51, choose([0xb9cd32, 0x85bf3a, 0x1f8944, 0x398d2d]), 7)
}
function slab(x, y, w, d, z, top, side = 0x99663f) {
  const loop = (a, u) =>
    [
      [1, 0.83],
      [0.89, 1],
      [-0.89, 1],
      [-1, 0.83],
      [-1, -0.83],
      [-0.89, -1],
      [0.89, -1],
      [1, -0.83],
    ].map(([i, j]) => [x + i * (w / 2 + a), y + j * (d / 2 + a), u])
  let p = loop(0.05, -0.36)
  for (let [a, h, c] of [
    [0.1, -0.25, 0x366659],
    [0.08, z - 0.14, side],
    [0.06, z - 0.08, 0xdfb776],
    [0, z, top],
  ]) {
    let q = loop(a, h)
    join(p, q, c)
    p = q
  }
  lid(p, top)
}
function arch(x, y, z, w, d, h, c = cream) {
  house(x, y, z, w, d, h, 0, 0xbf432b, c)
  for (let i = -2; i < 3; i++) {
    box(x + (i * w) / 5, y + d * 0.51, z, 0.058, 0.09, h, cream)
    box(x + (i * w) / 5, y + d * 0.51, z + h - 0.08, 0.116, 0.098, 0.068, 0xffdda5)
  }
  box(x, y + d * 0.5, z + h, w * 1.1, 0.17, 0.04, cream)
  lamp(x, y + d * 0.54, z + h, 0.67)
}
function street(x, y, w, d) {
  box(x, y, 0.005, w, d, 0.024, 0x888e86)
  for (let i = 0; i < Math.floor(Math.max(w, d) * 3); i++)
    box(
      w > d ? x - w / 2 + 0.2 + i * 0.33 : x,
      w > d ? y : y - d / 2 + 0.2 + i * 0.33,
      0.03,
      w > d ? 0.16 : 0.015,
      d > w ? 0.16 : 0.015,
      0.006,
      cream,
    )
}
function boat(x, y, z = 0) {
  box(x, y, z, 0.42, 0.16, 0.048, red, 0, cream, 1.18)
  tube([x, y, z], [x, y, z + 0.41], 0.009, 0.006, ink)
  tri([x + 0.018, y, z + 0.38], [x + 0.188, y, z + 0.087], [x + 0.018, y, z + 0.08], cream)
  tri([x - 0.02, y, z + 0.32], [x - 0.02, y, z + 0.09], [x - 0.21, y, z + 0.12], gold)
}
function coast() {
  slab(0, 0, 10, 7.3, -0.065, 0x22b8b0)
  for (let i = 0; i < 100; i++) {
    const x = range(-4.4, 4.4),
      y = range(2.48, 3.5)
    box(x, y, -0.055, range(0.04, 0.38), 0.02, 0.01, choose([0x70e5cd, 0xcaffef]))
  }
  for (let i = -4.3; i < 4.4; i += 0.07) blob(i, 2.37, -0.015, 0.1, 0.06, range(0.025, 0.08), 0xdcfff4, 4)
  boat(2.9, 3.05, -0.06)
  boat(-1.75, 2.96, -0.06)
  boat(1.3, 2.77, -0.06)
}
function colombo() {
  coast()
  slab(0, -0.49, 9.82, 5.66, 0, sand)
  box(0, -0.45, 0.001, 9.18, 5.13, 0.006, 0xe4c68b)
  street(0, 1.05, 9.2, 0.41)
  street(-0.71, -0.94, 0.36, 3.83)
  street(2.83, -0.86, 0.34, 4.03)
  street(1, -1.17, 6.5, 0.32)
  box(0.21, 1.66, 0.025, 7.95, 0.76, 0.072, 0x96c852)
  for (let i = 0; i < 14; i++) {
    const x = -3.9 + i * 0.59
    palm(x, 1.46, 0.09, range(0.36, 0.58))
    lamp(x, 1.38, 0.58, 0.33)
  }
  for (let i = 0; i < 35; i++) {
    let x = range(-3.4, 3.8),
      y = range(1.73, 2.05)
    cone(x, y, 0.09, 0.024, 0.019, 0.086, choose([red, ink, cream, gold]), 5)
    blob(x, y, 0.2, 0.025, 0.024, 0.027, 0x9a5731, 4)
  }
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 5; i++) {
      let x = -4.05 + i * 0.707,
        y = -2.48 + j * 0.73,
        h = j === 0 ? range(1.4, 2.86) : range(0.68, 1.59)
      if (j === 2 && i < 3) continue
      let base = choose([0x92c6d2, cream, 0xbdd7e6, 0x84aca7])
      box(x, y, 0.025, 0.548, 0.56, h, base)
      for (let r = 0.17; r < h - 0.06; r += 0.146) {
        box(x, y, r, 0.563, 0.579, 0.082, choose([0x357087, 0x286676, 0x496f8b]))
        if (rnd() < 0.36) lamp(x, y + 0.298, r, 0.32)
      }
      box(x, y, h + 0.03, 0.26, 0.3, 0.136, 0xb4cfdb)
    }
  arch(-3.35, -0.64, 0.02, 2.02, 0.57, 0.46)
  box(-3.35, 0.32, 0.04, 0.49, 0.49, 1.07, 0xdb923a)
  for (let h of [0.1, 0.82, 1.13]) box(-3.35, 0.32, h, 0.54, 0.54, 0.076, cream)
  for (let x of [-0.21, 0.21])
    for (let y of [-0.21, 0.21]) box(-3.35 + x, 0.32, 0.05, 0.06, 0.06, 1.09, cream)
  cone(-3.35, 0.32, 1.2, 0.34, 0.16, 0.25, 0x485564, 8)
  tube([-3.35, 0.576, 0.99], [-3.35, 0.605, 0.99], 0.119, 0.119, cream, 18)
  box(-3.35, 0.612, 1.026, 0.014, 0.012, 0.073, ink)
  box(-3.32, 0.612, 0.995, 0.07, 0.012, 0.012, ink)
  cone(0.24, -0.28, 0.03, 0.89, 0.88, 0.04, water, 40)
  const lotus = (x, y) => {
    lathe(
      x,
      y,
      0.06,
      [
        [0, 0.47],
        [0.2, 0.37, cream],
        [0.44, 0.13, 0x1da886],
        [2.42, 0.114, 0x22bc80],
        [2.6, 0.215, 0x0c6953],
        [2.71, 0.28, 0xfadc49],
        [2.98, 0.49, 0xf84384],
        [3.19, 0.404, 0xe92370],
        [3.39, 0.22, 0xff97c1],
        [3.43, 0.19, cream],
        [3.6, 0.072, gold],
        [4.16, 0.012, cream],
      ],
      20,
    )
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12,
        p = (r, j, z) => [x + r * cos(j), y + r * sin(j), z]
      const lo = p(0.29, a, 2.76),
        hi = p(0.51, a, 3.38),
        r = p(0.5, a + 0.23, 3.07),
        l = p(0.5, a - 0.23, 3.07)
      tri(lo, r, hi, 0xff76ac)
      tri(lo, hi, l, 0xe21d65)
      lamp(...p(0.486, a, 3.08), 0.88)
    }
    lamp(x, y, 4.2, 1.1)
  }
  lotus(0.24, -0.25)
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 8; i++) {
      let x = -0.21 + i * 0.57,
        y = -2.73 + j * 0.74
      house(
        x,
        y,
        0.02,
        0.48,
        0.51,
        range(0.52, 1.09),
        0,
        choose([red, 0x087a7b, 0xc85931]),
        choose([cream, 0xf98956, 0xffdc77]),
      )
    }
  const mx = 1.93,
    my = -0.46
  for (let i = 0; i < 11; i++) box(mx, my, 0.035 + i * 0.097, 1.26, 0.62, 0.098, i % 2 ? cream : red)
  for (let i = -2; i <= 2; i++)
    for (let h of [0.1, 0.45, 0.8]) box(mx + i * 0.238, my + 0.316, h, 0.116, 0.025, 0.21, ink)
  for (let i of [-1, 0, 1]) {
    let x = mx + i * 0.53,
      y = my + 0.15
    for (let j = 0; j < 5; j++)
      cone(x, y, 1.11 + j * 0.076, 0.124, 0.124, j === 4 ? 0.1 : 0.077, j % 2 ? cream : red)
    lathe(
      x,
      y,
      1.5,
      [
        [0, 0.13],
        [0.13, 0.173, cream],
        [0.29, 0.13, red],
        [0.433, 0.019, 0xff6251],
        [0.54, 0.009, gold],
      ],
      12,
    )
    lamp(x, y, 1.95, 0.5)
  }
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 4; i++) {
      let x = j === 0 ? 1.25 + i * 0.364 : 3.38 + i * 0.31
      box(x, 0.484, 0.04, 0.288, 0.28, 0.28, choose([0x469c80, 0xf7be62, 0xff9763]))
      for (let d = -1; d < 2; d++)
        box(x + d * 0.102, 0.55, 0.32, 0.102, 0.48, 0.06, d === 0 ? cream : choose([red, 0x18aca1, gold]))
    }
  arch(3.8, -0.52, 0.04, 1.22, 0.55, 0.72)
  for (let i = 0; i < 59; i++) {
    let x = range(-4.22, 4.41)
    tree(x, choose([-3.006, 0.767]), 0.032, range(0.28, 0.48))
  }
  for (let i = 0; i < 11; i++) {
    let x = range(-4.12, 4.12)
    box(x, 1.056, 0.042, 0.203, 0.097, 0.064, choose([red, gold, cream, ink]))
    box(x, 1.056, 0.108, 0.117, 0.086, 0.049, 0x7ac4ca)
  }
}
function matara() {
  coast()
  slab(-2.65, -0.46, 4.44, 5.59, 0, 0x8fbd4c)
  slab(2.74, -0.49, 4.14, 5.58, 0, 0x96c04d)
  street(-2.75, 1.46, 3.7, 0.32)
  street(2.64, 1.46, 3.83, 0.32)
  for (let y of [-1.7, 1.45]) {
    box(0.11, y, 0.22, 2.56, 0.37, 0.08, 0x777364)
    for (let d of [-1, 1]) box(0.11, y + d * 0.19, 0.255, 2.56, 0.04, 0.09, cream)
    for (let x = -0.69; x < 1; x += 0.48) box(x, y, -0.053, 0.102, 0.33, 0.29, 0xdbc9a3)
  }
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 2; j++) arch(-4 + i * 0.69, -2.71 + j * 0.74, 0.01, 0.53, 0.48, range(0.31, 0.51))
  function star(x, y) {
    cone(x, y, 0, 1.39, 1.38, 0.02, water, 36)
    const loop = (r, h) =>
      Array.from({ length: 12 }, (_, i) => [
        x + cos((i * PI) / 6) * r * (i % 2 ? 0.65 : 1),
        y + sin((i * PI) / 6) * r * (i % 2 ? 0.65 : 1),
        h,
      ])
    let a = loop(1.28, 0.02),
      b = loop(1.25, 0.43)
    join(a, b, 0xb77845)
    lid(b, 0xffd194)
    let d = loop(1.08, 0.444)
    lid(d, 0x828547)
    for (let i = 0; i < 6; i++)
      house(
        x + 0.45 * cos((i * PI) / 3),
        y + 0.45 * sin((i * PI) / 3),
        0.45,
        0.41,
        0.255,
        0.18,
        (i * PI) / 3 + 1.57,
      )
    box(x, y + 1.11, 0.09, 0.41, 1.16, 0.09, 0xc6742a)
  }
  star(-2.32, -0.02)
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 5; i++)
      house(1.32 + i * 0.696, -2.55 + 0.79 * j, 0.01, 0.52, 0.5, 0.34, 0, choose([red, 0xc65a3f, ink]), cream)
  arch(2.4, 0.66, 0.03, 2.4, 0.8, 0.58)
  lathe(
    3.84,
    0.76,
    0.02,
    [
      [0, 0.388],
      [0.21, 0.32, cream],
      [1.49, 0.239, cream],
      [1.52, 0.324, ink],
      [1.62, 0.32, cream],
      [1.68, 0.236, ink],
      [1.91, 0.21, gold],
      [2.06, 0.094, red],
      [2.21, 0.02, ink],
    ],
    12,
  )
  lamp(3.84, 0.76, 1.9, 2)
  for (let i = 0; i < 18; i++) palm((i < 9 ? -4.52 : 1.07) + (i % 9) * 0.398, 1.96, 0, range(0.5, 0.91))
  for (let i = 0; i < 85; i++) {
    let x = choose([range(-4.4, -3.95), range(4.24, 4.52), range(0.9, 1.2)])
    tree(x, range(-2.86, 1.13), 0.03, range(0.36, 0.84))
  }
}
function hills() {
  slab(0, 0, 9.56, 6.9, 0, 0x92c847)
  for (let i = 0; i < 9; i++) {
    let x = -4 + i,
      y = -2.35 + 0.4 * sin(i),
      h = range(1, 2.74)
    for (let j = 0; j < 11; j++)
      cone(
        x,
        y,
        (j * h) / 11,
        1.29 - j * 0.09,
        1.22 - j * 0.09,
        h / 11,
        choose([0x75ae27, 0x9bc837, 0x589b31, 0x469541]),
        16,
      )
    for (let j = 0; j < 6; j++)
      tree(x + range(-0.25, 0.25), y + range(-0.22, 0.22), h - 0.1, range(0.36, 0.68))
  }
  lathe(
    0.35,
    1.72,
    0,
    [
      [0, 3.2],
      [0.048, 3.14, 0x75deb9],
      [0.06, 3.01, 0x35b2bf],
    ],
    48,
    0.445,
  )
  boat(1.93, 1.5, 0.075)
  boat(-0.53, 2.3, 0.075)
  street(-0.19, -0.18, 8.35, 0.325)
  for (let i = 0; i < 10; i++)
    house(-4 + i * 0.81, -0.78, 0.02, 0.63, 0.546, range(0.38, 0.62), 0, choose([red, ink, 0xd97a38]), cream)
  arch(-1.4, 0.55, 0.03, 1.82, 0.58, 0.64, 0xde6642)
  box(-1.53, 0.55, 0.04, 0.53, 0.55, 1.28, 0xc34126)
  for (let i of [0.38, 0.76, 1.25]) box(-1.53, 0.55, i, 0.56, 0.58, 0.055, cream)
  tube([-1.53, 0.83, 1.04], [-1.53, 0.86, 1.04], 0.129, 0.129, cream, 20)
  box(-1.53, 0.87, 1.09, 0.015, 0.01, 0.089, ink)
  box(-1.49, 0.87, 1.05, 0.089, 0.01, 0.017, ink)
  cone(-1.53, 0.55, 1.36, 0.47, 0.051, 0.53, ink, 4)
  lamp(-1.53, 0.88, 1.04, 1)
  for (let i = 0; i < 127; i++) {
    let x = range(-4.55, 4.55),
      y = range(0.23, 3.05)
    if ((x > -2.89 && x < 3.63 && y > 0.43) || (x < 0 && x > -2.73) || (x > 0 && x < 2.43)) continue
    for (let j = 0; j < 3; j++)
      cone(
        x,
        y,
        j * 0.15,
        0.21 - j * 0.039,
        0.021,
        range(0.3, 0.63),
        choose([0x126651, 0x3e8c36, 0x298354]),
        7,
      )
  }
  for (let i = 0; i < 36; i++) {
    tree(range(0.44, 2.22), range(0.1, 0.48), 0.022, range(0.22, 0.46))
    blob(range(0.48, 2.29), range(0.56, 0.75), 0.11, 0.1, 0.11, 0.1, choose([red, gold, 0xff69a6]), 4)
  }
  for (let i = 0; i < 14; i++) box(-1.7 + i * 0.245, 3.125, 0.07, 0.25, 0.117, 0.043, 0xca8141)
}
export function make(name) {
  ;({ colombo, matara, nuwaraeliya: hills })[name]()
}

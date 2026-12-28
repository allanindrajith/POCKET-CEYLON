import { clearings } from './habitats.js'
import { smooth, sin, cos, tau, PI, clamp, track, rgb, normal, dot, cross, sub } from './math.js'
// A reusable batch for each moving object. Retain the typed arrays between frames.
function batch(count = 900) {
  const pos = new Float32Array(count * 9),
    colors = new Uint8Array(count * 9)
  return { pos, colors, size: 0 }
}
const sun = normal([-0.75, -0.26, 1.13])
export function life() {
  const meshes = []
  let m, i, origin, cs, sn, sz
  function group() {
    m = meshes[i] ?? (meshes[i] = batch())
    i++
    m.size = 0
  }
  function frame(pos, a = 0, s = 1) {
    origin = pos
    cs = cos(a)
    sn = sin(a)
    sz = s
  }
  function p(x, y, z) {
    return [origin[0] + sz * (x * cs - y * sn), origin[1] + sz * (x * sn + y * cs), origin[2] + sz * z]
  }
  function tri(a, b, c, k, two = false) {
    let f = dot(normal(cross(sub(b, a), sub(c, a))), sun)
    const v = clamp(0.78 + (two ? Math.abs(f) : f) * 0.35, 0.46, 1.17)
    const color = rgb(k)
    for (const t of [a, b, c])
      for (let j = 0; j < 3; j++) {
        m.pos[m.size] = t[j]
        m.colors[m.size++] = Math.min(255, color[j] * v)
      }
  }
  function quad(a, b, c, d, col) {
    tri(a, b, c, col)
    tri(a, c, d, col)
  }
  function box(x, y, z, w, d, h, k, roof = k) {
    const base = [
      [x - w / 2, y - d / 2],
      [x + w / 2, y - d / 2],
      [x + w / 2, y + d / 2],
      [x - w / 2, y + d / 2],
    ]
    let b = base.map(([u, v]) => p(u, v, z)),
      t = base.map(([u, v]) => p(u, v, z + h))
    for (let j = 0; j < 4; j++) quad(b[j], b[(j + 1) % 4], t[(j + 1) % 4], t[j], k)
    quad(...t, roof)
  }
  function car(t, j) {
    frame(track(t), Math.atan(0.24 - 0.312 * t))
    box(0, 0, -0.024, 0.424, 0.223, 0.07, 0x17222b)
    box(0, 0, 0.043, 0.439, 0.246, 0.254, 0x007ace)
    box(0, 0, 0.149, 0.444, 0.253, 0.118, 0x53acdc)
    for (let a of [-1, 1])
      for (let b = -1; b <= 1; b++) {
        const c = b * 0.126,
          h = a * 0.13
        quad(
          p(c - 0.049, h, 0.17),
          p(c + 0.049, h, 0.17),
          p(c + 0.049, h, 0.245),
          p(c - 0.049, h, 0.245),
          0x0e314b,
        )
      }
    box(0, 0, 0.272, 0.453, 0.256, 0.039, 0x168bdd, 0x3ba8ef)
    if (j === 0 || j === 4) {
      const side = j ? 1 : -1
      box(0.21 * side, 0, 0.06, 0.057, 0.232, 0.168, 0xfacc32)
      box(0.233 * side, 0, 0.162, 0.032, 0.19, 0.109, 0x173750)
      box(0.23 * side, 0, 0.054, 0.034, 0.256, 0.054, 0xe42d17)
    }
  }
  function boat(x, y, angle, s, time, color) {
    group()
    frame([x, y, 0.05 + 0.019 * sin(time * 1.68)], angle, s)
    const pts = [
      [-0.53, -0.12],
      [-0.1, -0.178],
      [0.36, -0.126],
      [0.653, 0],
      [0.36, 0.126],
      [-0.1, 0.178],
      [-0.53, 0.12],
    ]
    const deck = pts.map(([a, b]) => p(a, b, 0.126))
    for (let t = 0; t < pts.length; t++) {
      const u = (t + 1) % pts.length
      tri(deck[t], deck[u], p(0, 0, 0.126), 0xffdda0)
      const base = (q) => p(q[0] * 0.75, q[1] * 0.61, 0)
      quad(base(pts[t]), base(pts[u]), deck[u], deck[t], color)
    }
    box(0.05, 0, 0.122, 0.028, 0.027, 1.12, 0x5c4332)
    const sway = sin(time * 1.68) * 0.052
    for (let j = 0; j < 2; j++) {
      const dir = j ? 0.51 : -0.531
      const v = (k, t) =>
        p(
          0.05 + dir * k * (1 - t),
          k * (0.14 + 0.045 * sin(time)) + 0.18 * sin(k * PI) * (1 - t) + sway * t,
          0.25 + t * (j ? 0.743 : 0.966),
        )
      for (let l = 0; l < 4; l++) {
        let a = l * 0.25,
          b = a + 0.25
        const k = j ? 0xfff9e2 : l === 2 ? color : 0xfffaf0
        tri(v(a, 0), v(b, 0), v(a, 1), k, true)
      }
    }
  }
  function balloon(x, y, h, s, time, k, other) {
    group()
    frame([x, y, h], time * 0.16, s)
    const form = [
      [0, 0.123],
      [0.2, 0.223],
      [0.455, 0.43],
      [0.757, 0.521],
      [0.95, 0.492],
      [1.14, 0.377],
      [1.252, 0.215],
      [1.297, 0.001],
    ]
    for (let j = 0; j < 16; j++) {
      const vertex = (r, t) => p(cos((r * tau) / 16) * t[1], sin((r * tau) / 16) * t[1], t[0])
      for (let l = 0; l < form.length - 1; l++) {
        quad(
          vertex(j, form[l]),
          vertex(j + 1, form[l]),
          vertex(j + 1, form[l + 1]),
          vertex(j, form[l + 1]),
          j % 4 === 0 ? other : j % 2 ? k : 0xfff4c8,
        )
      }
    }
    box(0, 0, -0.34, 0.188, 0.177, 0.165, 0x8a421a, 0x422817)
    for (let u of [-1, 1]) box(0.083 * u, 0, -0.195, 0.015, 0.019, 0.211, 0x643814)
  }
  function bird(t, j) {
    const u = t * 0.245 + j * 0.25
    group()
    frame(
      [6.5 * cos(u) + 0.34 * j, 3.1 * sin(u) - 2.86 + j * 0.35, 3 + 0.26 * sin(u * 3) + j * 0.103],
      Math.atan2(3.1 * cos(u), -6.5 * sin(u)),
      0.81 + j * 0.046,
    )
    const tip = 0.17 * sin(4.6 * t + j)
    tri(p(0.125, 0, 0), p(-0.13, 0.049, 0), p(-0.12, -0.048, 0), 0xfff9ea, true)
    for (const side of [-1, 1]) {
      const a = p(0.04, 0, 0.008),
        b = p(-0.06, 0, 0),
        c = p(0.013, side * 0.147, 0.075 + tip * 0.49),
        d = p(-0.06, side * 0.157, 0.06 + tip * 0.49)
      tri(a, b, c, 0xfffdf3, true)
      tri(b, c, d, 0xfffef8, true)
      tri(c, d, p(-0.09, side * 0.3, tip), 0xfffdf7, true)
    }
  }
  // The same triangle stream is used by the WebGL and CPU maps.
  function oval(x, y, z, rx, ry, rz, c, n = 7, bands = 4) {
    let prev
    for (let j = 0; j <= bands; j++) {
      const angle = PI * (j / bands - 0.5),
        r = cos(angle),
        ring = []
      for (let a = 0; a < n; a++)
        ring.push(p(x + rx * r * cos((tau * a) / n), y + ry * r * sin((tau * a) / n), z + rz * sin(angle)))
      if (prev)
        for (let a = 0; a < n; a++) {
          const b = (a + 1) % n
          if (j > 1) tri(prev[a], prev[b], ring[b], c)
          if (j < bands) tri(prev[a], ring[b], ring[a], c)
        }
      prev = ring
    }
  }
  function elephant(time, x, y, scale) {
    const skin = scale > 0.6 ? 0x8d8385 : 0xafa29a
    function o(a, b, c, d, e, f, col = skin, n = 7, h = 4) {
      oval(x + a * scale, y + b * scale, c * scale, d * scale, e * scale, f * scale, col, n, h)
    }
    o(0.02, 0, 0.035, 0.5, 0.25, 0.036, 0x557333)
    for (let dir of [-1, 1]) {
      for (let j of [-1, 1]) {
        o(0.208 * j, 0.117 * dir, 0.23, 0.097, 0.093, 0.222, dir > 0 ? skin : 0x665e62, 6, 3)
        o(0.208 * j - 0.009, 0.117 * dir, 0.088, 0.104, 0.094, 0.068, 0x847a78, 5, 3)
      }
    }
    o(0.007, 0, 0.465, 0.389, 0.242, 0.296, skin, 10, 6)
    o(-0.303, 0, 0.595, 0.213, 0.219, 0.224, skin, 9, 5)
    for (let side of [-1, 1]) {
      o(-0.222, side * (0.193 + 0.036 * sin(time * 2.55)), 0.579, 0.156, 0.055, 0.185, 0x776c6c)
      o(-0.448, 0.158 * side, 0.619, 0.028, 0.027, 0.028, 0x181e20, 5, 3)
      o(-0.487, 0.115 * side, 0.477, 0.071, 0.024, 0.023, 0xffefce, 5, 3)
    }
    let last
    for (let j = 0; j <= 8; j++) {
      const f = j / 8,
        rad = (0.094 - 0.064 * f) * scale
      const tx = x + scale * (-0.422 - 0.175 * f - 0.052 * sin(f * 3.52) + f * 0.076 * sin(time * 2)),
        tz = scale * (0.589 - 0.423 * f + 0.034 * sin(6 * f + time))
      const ring = []
      for (let k = 0; k < 7; k++) ring.push(p(tx + rad * cos((tau * k) / 7), y + rad * sin((tau * k) / 7), tz))
      if (last) for (let k = 0; k < 7; k++) quad(ring[k], ring[(k + 1) % 7], last[(k + 1) % 7], last[k], skin)
      last = ring
    }
  }
  function cascade(time) {
    oval(0, 0, 0, 0.78, 0.54, 0.34, 0x477342, 12, 5)
    for (let i = 0; i < 4; i++) {
      const f = i * 0.23
      oval(0, -0.18, 0.27 + f, 0.63 - f * 0.29, 0.4 - f * 0.22, 0.242, 0x887d61)
      for (let sign of [-1, 1])
        oval(sign * (0.461 - 0.22 * f), 0.06, 0.23 + f, 0.156, 0.22, 0.22, i % 2 ? 0x96bf47 : 0x356d3b)
    }
    oval(0, 0.193, 0.272, 0.502, 0.409, 0.076, 0x27c0c7, 12, 4)
    for (let k = 0; k < 7; k++) {
      const x = (k - 3) * 0.053
      const drop = (f) =>
        p(x * (1 + f * 0.65), 0.024 + 0.295 * f + 0.015 * sin(f * 21 + k), 1.135 - 0.795 * f * f)
      let last = drop(0)
      for (let j = 1; j <= 9; j++) {
        const next = drop(j / 9)
        const u = drop((j - 1) / 9),
          v = drop(j / 9)
        u[0] += 0.063 * sz * cs
        u[1] += 0.063 * sz * sn
        v[0] += 0.063 * sz * cs
        v[1] += 0.063 * sz * sn
        quad(last, next, v, u, sin(j - 7 * time + k * 0.6) > 0.06 ? 0xebffff : 0x89e3ef)
        last = next
      }
      const f = (time * 1.58 + k * 0.392) % 1
      oval(x * 1.53, 0.26 + 0.2 * f, 0.352 + 0.12 * sin(f * PI), 0.063, 0.044, 0.043, 0xe7ffff, 5, 3)
    }
  }
  function details(time, zoom) {
    const size = smooth(1.075, 1.65, zoom)
    for (const [, x, y, z, a, f, kind] of clearings) {
      m = meshes[i] ?? (meshes[i] = batch(2200))
      i++
      m.size = 0
      if (size <= 0) continue
      frame([x, y, z - 0.34 * (1 - size)], a, f * size)
      if (kind === 'falls') cascade(time)
      else {
        oval(0, 0, -0.22, 0.9, 0.64, 0.38, 0x468337, 11, 5)
        oval(0, 0, -0.024, 0.81, 0.528, 0.127, 0x96be43, 12, 4)
        oval(-0.48, 0.058, 0.092, 0.32, 0.24, 0.043, 0x56c9c0, 8, 4)
        frame([x, y, z + 0.061 * size], a, f * size)
        elephant(time + x, -0.057, -0.076, 1)
        elephant(time + x + 1.25, 0.417, 0.194, 0.52)
      }
    }
  }

  return function tick(time, zoom) {
    i = 0
    group()
    const center = 1.008 * sin(time * 0.36 + 0.51)
    for (let j = 0; j < 5; j++) car(center + (j - 2) * 0.465, j)
    boat(
      6.98 + 0.55 * cos(time * 0.097),
      -2.67 + 1.43 * sin(time * 0.097),
      1.04 + 0.24 * sin(time * 0.21),
      0.95,
      time,
      0xef5732,
    )
    boat(
      -7.32 + 0.66 * sin(time * 0.146),
      5.51 + 0.99 * cos(time * 0.126),
      -0.38 + sin(time * 0.15) * 0.24,
      0.85,
      time + 2,
      0xce4626,
    )
    boat(
      4.08 + 1.24 * cos(time * 0.125),
      9.51 + 0.62 * sin(time * 0.125),
      2.96 + 0.2 * sin(time * 0.22),
      0.76,
      time + 8,
      0x2d8fa3,
    )
    balloon(
      -6.21 + 0.43 * cos(time * 0.139),
      -1.23 + 0.49 * sin(time * 0.12),
      2.91 + 0.203 * sin(time * 0.51),
      1.06,
      time,
      0xde3c18,
      0xf5961a,
    )
    balloon(
      3.51 + 0.295 * sin(time * 0.21),
      -6.27 + 0.56 * cos(time * 0.143),
      1.83 + 0.182 * cos(time * 0.45),
      0.697,
      time,
      0xf8a820,
      0xdc4624,
    )
    for (let j = 0; j < 4; j++) bird(time, j)
    if (zoom != null) details(time, zoom)
    return meshes
  }
}

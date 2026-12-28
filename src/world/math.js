export const { sin, cos, pow, round, floor, ceil, min, max, abs, sqrt, hypot, PI, exp } = Math
export const tau = PI * 2,
  clamp = (a, b = 0, c = 1) => max(b, min(a, c)),
  mix = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, t) => {
  t = clamp((t - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export const rnd = random(38955),
  range = (a, b) => mix(a, b, rnd()),
  choose = (a) => a[floor(a.length * rnd())]
const field = Float32Array.from({ length: 65536 }, () => rnd() * 2 - 1)
function at(i, j) {
  return field[(i & 255) + ((j & 255) << 8)]
}
export function n(x, y, f = 1) {
  x *= f
  y *= f
  const u = floor(x),
    v = floor(y),
    a = smooth(0, 1, x - u),
    b = smooth(0, 1, y - v)
  return mix(mix(at(u, v), at(u + 1, v), a), mix(at(u, v + 1), at(u + 1, v + 1), a), b)
}
export const fbm = (x, y, f = 1) =>
  n(x, y, f) +
  n(x + 15, y, 2.12 * f) * 0.51 +
  n(x - 10, y - 10, 4.38 * f) * 0.23 +
  n(x, y + 9, 8.7 * f) * 0.1
export function closest(poly, x, y) {
  let d = Infinity,
    inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = poly[j],
      [c, e] = poly[i],
      dx = c - a,
      dy = e - b
    if (b > y != e > y && x < ((c - a) * (y - b)) / (e - b) + a) inside = !inside
    const t = clamp(((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1))
    const v = (a + dx * t - x) ** 2 + (b + dy * t - y) ** 2
    if (v < d) d = v
  }
  return (inside ? 1 : -1) * sqrt(d)
}
export const rgb = (c) => (Array.isArray(c) ? c : [(c >>> 16) & 255, (c >>> 8) & 255, c & 255])
export const tint = (col, f) => rgb(col).map((c) => clamp(c * f, 0, 255))
export const blend = (c, d, f) => {
  let b = rgb(d)
  return rgb(c).map((a, i) => mix(a, b[i], clamp(f)))
}
export const add = (v, w) => v.map((a, i) => a + w[i]),
  sub = (v, w) => v.map((a, i) => a - w[i]),
  mul = (v, f) => v.map((a) => a * f)
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d]
export const normal = (p) => mul(p, 1 / (hypot(...p) || 1))
export const circle = (cx, cy, rx, ry, start = 0, segments = 24) =>
  Array.from({ length: segments }, (_, i) => [
    cx + rx * cos(start + (i * tau) / segments),
    cy + ry * sin(start + (i * tau) / segments),
  ])
export function track(t) {
  return [1.56 + t, 4.56 + 0.24 * t - 0.156 * t * t, 1.575 + t * 0.035]
}

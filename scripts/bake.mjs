import { create, shore } from './island.js'
import { faces, lights } from './carve.js'
import { writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { execFileSync } from 'node:child_process'
import {
  rnd,
  round,
  max,
  min,
  abs,
  ceil,
  floor,
  mix,
  clamp,
  blend,
  fbm,
  exp,
  smooth,
  sin,
  cos,
  n,
  sqrt,
} from '../src/world/math.js'

create()
// Orthographic depth atlas from the key light, and a second one overhead for ambient contact.
const S = 1800,
  scale = S / 24
function atlas(lx, ly) {
  const data = new Float32Array(S * S)
  const project = ([x, y, h]) => [(x + h * lx) * scale + S * 0.5, (y + h * ly) * scale + S * 0.5, h]
  for (const [a, b, c] of faces) {
    const [x, y, h] = project(a),
      [xx, yy, H] = project(b),
      [X, Y, Z] = project(c)
    const u = xx - x,
      v = yy - y,
      i = X - x,
      j = Y - y,
      det = u * j - i * v
    if (!det) continue
    for (let iy = ceil(min(y, yy, Y)); iy <= max(y, yy, Y); iy++) {
      for (let ix = ceil(min(x, xx, X)); ix <= max(x, xx, X); ix++) {
        const f = ((ix - x) * j - (iy - y) * i) / det,
          g = ((iy - y) * u - (ix - x) * v) / det
        if (f < 0 || g < 0 || f + g > 1) continue
        const id = iy * S + ix
        data[id] = max(data[id], h + f * (H - h) + g * (Z - h))
      }
    }
  }
  return function shade(p) {
    const [x, y, z] = project(p)
    let count = 0,
      samples = lx ? 13 : 20
    for (let i = 0; i < samples; i++) {
      const r = lx ? 0.34 + i * 0.204 : 1.1 + i * 0.96
      let delta = data[round(y + sin(i * 2.4) * r) * S + round(x + cos(i * 2.4) * r)] - z
      count += clamp((delta - (lx ? 0.046 : r * 0.01 + 0.027)) * (lx ? 24 : 7.3))
    }
    return count / samples
  }
}
const shadow = atlas(0.7, 0.218),
  ambient = atlas(0, 0)
const cache = new Map()
function shade(p) {
  if (cache.has(p)) return cache.get(p)
  let q = 1 - shadow(p) * 0.283 - ambient(p) * 0.404
  cache.set(p, q)
  return q
}
const count = faces.length,
  bytes = Buffer.alloc(4 + count * 24)
bytes.writeUInt32LE(count)
let offset = 4
for (const [a, b, c, color] of faces) {
  const center = a.map((v, i) => (v + b[i] + c[i]) / 3)
  const mean = shade(center)
  for (const pt of [a, b, c]) {
    for (let l = 0; l < 3; l++) {
      bytes.writeInt16LE(round(pt[l] * 2048), offset)
      offset += 2
    }
    bytes[offset++] = clamp(round((shade(pt) * 0.65 + mean * 0.35) * 255), 0, 255)
  }
  for (const k of color) bytes[offset++] = clamp(round(k), 0, 255)
}
writeFileSync('public/island.bin', gzipSync(bytes, { level: 9 }))
writeFileSync(
  'src/world/lamps.json',
  JSON.stringify(lights.map((p) => p.map((c) => round(c * 1000) / 1000))),
)
console.log(count, 'triangles baked')
// The apron of aquamarine shallows and surf. Coordinates cover 18 by 26 model units.
const W = 1260,
  H = 1820,
  B = Buffer.alloc(W * H * 4)
for (let j = 0; j < H; j++)
  for (let i = 0; i < W; i++) {
    const x = (i - W / 2) / 70,
      y = (j - H / 2) / 70
    const s = shore(x, y)
    if (s < -2.01 || s > 0.36) continue
    let d = max(-s, 0),
      b = (j * W + i) * 4
    const f = fbm(x, y, 3.5),
      g = fbm(x + 15, y, 12.3),
      k = n(x - 5, y, 22)
    const falloff = 1 - smooth(0.05, 1.95, d + 0.16 * f)
    let c = blend(0x048b9f, 0x18f4d0, 0.21 + falloff * 0.6 + f * 0.23 + g * 0.128)
    c = blend(c, 0xc9fba8, smooth(0.36, 0, d) * 0.42)
    const wave = sin(36 * d + 3 * f + g * 2)
    let foam = clamp(0.79 - d * 2.1 + g * 0.53 + wave * 0.337 + k * 0.18)
    foam += smooth(0.38, 0, d) * rnd() * 0.6
    c = blend(c, 0xf3ffff, foam)
    if (rnd() > 0.977 && d < 0.65) c = blend(c, 0xf2ffe8, rnd() * 0.72)
    for (let t = 0; t < 3; t++) B[b + t] = c[t]
    B[b + 3] =
      255 *
      smooth(0, 1.2, 9 - abs(x)) *
      smooth(0, 1.1, 13 - abs(y)) *
      clamp(falloff * (0.94 + 0.182 * g + 0.09 * rnd()) * (1 - 0.17 * d))
  }
execFileSync(
  'magick',
  ['-size', W + 'x' + H, '-depth', '8', 'rgba:-', '-quality', '92', 'public/art/reef.webp'],
  { input: B },
)
console.log('Reef baked')

import {
  T,
  PI,
  TAU,
  sin,
  cos,
  abs,
  sqrt,
  max,
  min,
  noise,
  fb,
  exp,
  mix,
  smooth,
  clamp,
  col,
  lerp,
  vec,
  add,
  group,
  grid,
  tree,
  water,
  meadow,
  mist,
  distanceHills,
  ripple,
  particles,
} from './studio.js'
import { elephant } from './animals.js'
export const mountains = [
  'little-adams-peak',
  'knuckles',
  'pidurangala',
  'bible-rock',
  'worlds-end',
  'liptons-seat',
  'sigiriya',
  'dambulla',
]
export const coast = ['mirissa', 'nilaveli', 'hiriketiya', 'bentota', 'arugam-bay', 'pasikudah', 'casuarina']
export const wild = [
  'udawalawe',
  'minneriya',
  'yala',
  'wilpattu',
  'bundala',
  'sinharaja',
  'madu-ganga',
  'castlereagh',
  'vankalai',
  'kalametiya',
]
export const stroll = [
  'galle-fort',
  'galle-face',
  'gregory-lake',
  'horton-plains',
  'pekoe-trail',
  'peradeniya',
  'hakgala',
  'seethawaka',
  'viharamahadevi',
]
export const built = ['dehiwala', 'pinnawala', 'ridiyagama', 'nine-arch', 'jaffna-fort']
export const landIds = [...mountains, ...coast, ...wild, ...stroll, ...built]
const roof = '#98472a',
  reed = '#c0a054',
  wood = '#523927',
  pale = '#f6ebce'
function lodge(s, x, y, z, k = 1, c = pale) {
  const { put } = s
  put('box', c, [x, y + 0.43 * k, z], [k * 1.81, k * 0.89, k * 1.23], undefined, 'stone')
  put('box', wood, [x, y + 0.34 * k, z + 0.624 * k], [0.27 * k, 0.68 * k, 0.053 * k])
  for (let d of [-1, 1]) {
    put('box', '#31565a', [x + d * k * 0.55, y + 0.52 * k, z + 0.621 * k], [0.316 * k, 0.33 * k, 0.04 * k])
    put(
      'box',
      roof,
      [x, y + 1.046 * k, z + d * 0.43 * k],
      [2.074 * k, 0.081 * k, 0.99 * k],
      [d * 0.452, 0, 0],
    )
    for (let j = 0; j < 16; j++)
      put(
        'box',
        '#ae5030',
        [x + (j - 7.5) * k * 0.124, y + 1.088 * k, z + d * 0.43 * k],
        [0.03 * k, 0.033 * k, 0.978 * k],
        [d * 0.452, 0, 0],
      )
  }
}
function sail(s, x, z, k = 1, color = '#ffebc5', h = 0.07) {
  const g = group(s.scene, [x, h, z])
  g.scale.setScalar(k)
  add(g, s.shapes.ball, s.mat('#9e4d27'), [0, 0.065, 0], [0.78, 0.115, 0.207])
  add(g, s.shapes.pole, s.mat(wood), [-0.11, 0.72, 0], [0.016, 0.703 * 2, 0.016])
  const cloth = grid(12, 14, (u, v) => [-0.08 + u * v * 0.69, 1.35 - v * 1.09, 0.135 * sin(u * PI) * v])
  add(g, cloth, s.mat(color))
  s.animate.push((t) => {
    g.rotation.x = sin(t * 1.31 + x) * 0.106
    g.rotation.z = 0.042 * cos(t * 1.37)
    g.position.y = h + 0.028 * sin(t * 1.55)
    g.position.x = x + 0.34 * sin(t * 0.29)
    g.rotation.y = x * 0.24
  })
}
function birds(s, cy = 4, cz = -3, n = 6, k = 1) {
  for (let i = 0; i < n; i++) {
    let g = group(s.scene),
      l = []
    for (let d of [-1, 1]) {
      const a = group(g)
      l.push(a)
      add(a, s.shapes.leaf, s.mat(i % 3 ? pale : '#354047'), [0, 0, 0.13 * d], [0.072, 0.017, 0.17])
    }
    g.scale.setScalar(k)
    s.animate.push((t) => {
      const v = t * 0.138 + i * 0.33
      g.position.set(6 * sin(v), cy + 0.38 * cos(t + i) + sin(i * 25), cz + 2.1 * cos(v + i * 0.1))
      g.rotation.y = v * 0.79
      l.forEach((a, j) => (a.rotation.x = (j ? 1 : -1) * 0.52 * sin(t * 6 + i * 0.7)))
    })
  }
}
function rocky(s, x, y, z, k, color = '#684f3d', aspect = 1) {
  s.put(
    'boulder',
    color,
    [x, y, z],
    [k * 1.23, k * aspect, k],
    [s.r() * 0.36, s.r() * 4, 0.26 * s.r()],
    'stone',
  )
}
function high(s, i) {
  let { r, put, line } = s
  const h = (x, z) => {
    const d = Math.hypot(x, z),
      n = fb(0.67 * x + 7 * i, 0.67 * z),
      f = (n - 0.5) * 0.67
    if (i === 0)
      return (
        0.13 + 2.52 * exp(-0.56 * (x - 0.46 * sin(2 * z)) ** 2 - 0.025 * z * z) + 0.45 * cos(z * 1.57) + f
      )
    if (i === 1) {
      let v = 0
      for (let j = -2; j <= 2; j++)
        v = max(v, (2.77 + 1.18 * cos(j)) * exp(-0.74 * (x - 1.95 * j) ** 2 - 0.17 * (z - sin(j * 3.7)) ** 2))
      return f + 0.27 + v
    }
    if (i === 2) return -0.24 + 2.21 * smooth((3.64 - Math.hypot(x * 0.92, z)) / 2.3) + f * 0.36
    if (i === 3) return 0.06 + 3.42 * smooth((3.26 - Math.hypot(x * 0.91, z * 1.78)) / 1.37) + f * 0.74
    if (i === 4) return -0.56 + 4.19 * smooth((0.62 - z + sin(x * 0.84) * 0.77 + f * 1.8) / 0.98) + f
    if (i === 5) return 0.82 + 0.28 * x - 0.18 * z + 0.41 * sin(x + z * 0.46) + f * 0.45
    if (i === 6) return 0.13 + 3.13 * smooth((2.62 - Math.hypot(x, z * 1.26)) / 0.86) + f * 0.31
    return -0.18 + 2.97 * smooth((2.94 - Math.hypot(x * 0.74, z)) / 1.65) + f * 0.48
  }
  s.surface(
    30,
    s.eco ? 104 : 179,
    h,
    (x, y, z) => {
      let f = fb(x * 3, z * 3),
        rock =
          i === 4 ? y < 3.36 : i === 3 || i === 6 ? y > 0.47 && y < 3.24 : (i === 2 || i === 7) && y > 0.76
      if (rock) return lerp(i === 6 ? '#914627' : '#50493c', '#c1a17b', f)
      return lerp('#1f4d26', i === 0 ? '#c6ac4d' : '#a0ac42', f)
    },
    21,
  )
  for (let j = 0; j < 850; j++) {
    let x = (r() - 0.5) * 20,
      z = (r() - 0.5) * 20,
      y = h(x, z)
    if (z > 1.1 && z < 10 && abs(x) < 3.4 && i !== 6) continue
    if ((y < 0.71 && i !== 5) || (i <= 1 && y < 1.75) || (i === 4 && y > 3.7 && z < -1.9)) {
      const k = 0.18 + r() * 0.56
      put('rock', lerp('#15391d', '#69923b', r()), [x, y, z], [k, k * 1.56, k], undefined, 'stone')
    } else if (i === 1 || ((i === 3 || i === 6 || i === 7) && y > 0.51 && y < 3.02))
      rocky(s, x, y, z, r() * 0.26 + 0.12, i === 6 ? '#995434' : '#60594f')
  }
  if (i === 5) {
    for (let j = -9; j < 10; j++)
      for (let k = -16; k < 17; k++) {
        let z = j * 0.58 + 0.41 * sin(k * 0.26),
          x = k * 0.34 + 0.34 * sin(j * 0.44)
        if (abs(x - 0.42 * cos(z * 1.51)) < 0.44 || Math.hypot(x - 2, z + 1) < 0.99) continue
        put(
          'rock',
          lerp('#48732c', '#92ab37', r()),
          [x, h(x, z) + 0.125, z],
          [0.26, 0.25, 0.229],
          [0, r(), 0],
          'stone',
        )
      }
    lodge(s, 2, h(2, -1), -1, 0.76)
    tree(s, 2.86, h(2.86, -1.71), -1.71, 2.85)
  }
  if (i === 2) {
    rocky(s, -3, 0.83, -6, 1.134, '#a56235', 1.6)
    for (let j = 0; j < 40; j++) {
      let x = r() * 3.94 - 1.97,
        z = r() * 3 - 1.5
      rocky(s, x, h(x, z) - 0.043, z, r() * 0.48, '#8d775f', 0.31)
    }
  }
  if (i === 6) {
    for (let j = 0; j < 8; j++) {
      let x = ((j % 3) - 1) * 0.86,
        z = (Math.floor(j / 3) - 1) * 0.72
      put('box', j === 2 ? '#4a9393' : '#ae683d', [x, 3.313, z], [0.706, 0.088, 0.61])
      for (let d of [-1, 1]) put('box', '#bb7849', [x + 0.34 * d, 3.386, z], [0.041, 0.156, 0.641])
    }
    for (let j = 0; j < 55; j++) {
      let a = j * 0.041,
        d = 2.43 - j * 0.012
      put(
        'box',
        '#deb482',
        [d * cos(a), 0.32 + j * 0.055, d * 0.81 * sin(a)],
        [0.198, 0.089, 0.172],
        [0, -a, 0],
      )
    }
    for (let i = 0; i < 4; i++)
      for (let d of [-1, 1])
        put('box', i % 2 ? '#4e918a' : '#74a04c', [d * 1.46, 0.211, 3.9 + i * 1.13], [1.47, 0.16, 0.82])
  }
  if (i === 7) {
    for (let j = -2; j <= 2; j++) lodge(s, j * 1.04, 0.31, 2.09, 0.53, j === 0 ? '#f2c963' : pale)
    for (let j = 0; j < 13; j++)
      put('box', '#b49978', [0, 0.3 - j * 0.028, 2.49 + j * 0.136], [1.28, 0.077, 0.152])
    for (let j = 0; j < 21; j++) rocky(s, r() * 6 - 3, 2.48, 1.09, 0.61 + r() * 0.38, '#6f6658', 0.52)
  }
  if (i === 0 || i === 4) meadow(s, 490, 7, -4.1, 0.3, h, (x, y) => y < 2 || abs(x) < 0.47, 0.18)
  if (i === 1 || i === 4) mist(s, 0.53, 33, 0.69)
  distanceHills(s, i === 5 ? 6 : 4, -0.35)
  birds(s, i === 5 ? 2.86 : 4.09, -1.6, 4, 0.58)
  const views = [
    [0, 1.58, 0, 8.4, 0.92, 0.39],
    [0, 1.86, 0, 8.93, 0.34, 0.16],
    [0, 1.44, -1, 8.47, -0.049, 0.32],
    [0, 1.81, 0, 9.14, 0.61, 0.24],
    [0, 2.53, 0, 9.68, -0.65, 0.28],
    [0, 1.28, 0, 8.51, -0.37, 0.43],
    [0, 1.71, 0.39, 9.37, 0.48, 0.34],
    [0, 1.48, 0.73, 7.73, 0.18, 0.21],
  ]
  const p = views[i]
  s.frames = [
    p,
    [0, h(0, -0.63) + 0.38, -0.63, 5.6, -0.66, 0.28],
    [0, p[1], 0, p[3] * 1.19, p[4] + 1.29, 0.78],
  ]
  s.marks = [
    [0, h(0, 0) + 0.25, 0],
    [1.65, h(1.65, 0.1) + 0.19, 0.1],
  ]
}
function beach(s, i) {
  const { r, put } = s
  const [curve, tide, amount, angle, tint] = [
    [0.062, 0.36, 15, -0.61, '#057f88'],
    [0.012, 0.21, 7, 0.47, '#26aaa8'],
    [0.117, 0.27, 22, -0.16, '#15878a'],
    [-0.03, 0.26, 16, 0.61, '#168197'],
    [0.055, 0.42, 9, 0.27, '#176386'],
    [0.032, 0.11, 13, -0.38, '#25b2af'],
    [-0.023, 0.193, 23, 0.06, '#369b9d'],
  ][i]
  const shore = (x) => clamp(x * x * curve, -2.6, 5) + 0.39 * sin(x * 0.7 + i) + 0.12 * sin(x * 1.87)
  const h = (x, z) => {
    let k = z - shore(x)
    return -0.164 * k + 0.095 * (noise(x * 3, z * 4) - 0.48) + 0.22 * smooth(-k - 2)
  }
  s.surface(
    39,
    114,
    h,
    (x, y, z) =>
      lerp(
        lerp('#b3986b', '#fce7af', smooth(y * 6 + 0.1)),
        lerp('#31582a', '#87a04a', fb(x, z)),
        smooth((y - 0.42) * 3),
      ),
    16,
  )
  water(s, 0.014, tint, 65, tide * 0.12)
  for (let j = 0; j < 4; j++) {
    const g = grid(363, 5, (u, v) => [(u - 0.5) * 31, 0.05, v])
    const m = new T.MeshBasicMaterial({
      color: j ? '#e3faf3' : '#f7ffff',
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      side: T.DoubleSide,
    })
    const wave = add(s.scene, g, m)
    wave.frustumCulled = false
    s.animate.push((t) => {
      const f = (t * 0.169 + j * 0.25) % 1
      const p = g.attributes.position
      for (let k = 0; k < p.count; k++) {
        const x = p.getX(k),
          v = Math.floor(k / 364) / 5
        let z =
          shore(x) +
          5.88 * (1 - f) -
          0.56 +
          0.053 * sin(6 * x + t * 3) +
          0.145 * sin(1.6 * x + t + i) +
          v * (0.25 + 0.075 * sin(x * 8 + t))
        p.setXYZ(k, x, max(0.054, h(x, z) + 0.016) + sin(v * PI) * tide * 0.22, z)
      }
      p.needsUpdate = true
      m.opacity = 0.54 * sin(PI * f)
    })
  }
  for (let j = 0; j < amount; j++) {
    let x = r() * 20 - 10,
      z = shore(x) - 2.26 - r() * 2.93
    tree(s, x, h(x, z), z, 1.85 + r() * 1.88, i === 6 ? 'pine' : 'palm', '#36593b')
    tree(s, x, h(x, z), z + 0.35, 1.02, 'bush')
  }
  for (let j = 0; j < 145; j++) {
    let x = (r() - 0.5) * 24,
      z = shore(x) - 5.68 - r() * 6
    tree(s, x, h(x, z), z, 0.95 + r() * 1.55, 'tree', lerp('#205230', '#749638', r()))
  }
  if ([0, 2, 4].includes(i))
    for (let j = 0; j < 40; j++) {
      let x = (i === 0 ? 1 : r() > 0.5 ? -1 : 1) * (4 + r() * 3.14),
        z = shore(x) + r() * 1.52
      rocky(s, x, 0.06, z, r() * 0.834 + 0.126, '#615a4d')
    }
  if (i === 0) {
    rocky(s, 3.23, 0.15, 1.97, 1.257, '#776652')
    tree(s, 3.22, 1.21, 1.95, 1.32, 'palm')
  }
  if (i === 3)
    for (let d of [-1, 0, 1]) {
      const x = d * 1.78,
        z = shore(x) - 1.32
      put('pole', wood, [x, 0.84, z], [0.026, 1.32, 0.026])
      put('cone', d ? '#d05b38' : '#ffb734', [x, 1.56, z], [0.65, 0.33, 0.65])
      put('box', pale, [x - 0.31, h(x, z) + 0.149, z + 0.25], [0.43, 0.088, 0.93], [0.18, 0, 0])
    }
  if (i === 5) {
    // Pasikudah's shallow shelf carries a broken line of submerged reef.
    for (let j = 0; j < 75; j++) {
      let a = (j / 74) * 5 - 2.5,
        x = sin(a) * 5.24,
        z = cos(a) * 2.06 + 3.68
      if (x < 0 && x > -2.04) continue
      rocky(
        s,
        x,
        -0.174 + r() * 0.22,
        z + r() * 0.64,
        0.15 + r() * 0.35,
        lerp('#3f766b', '#a79e6b', r()),
        0.54,
      )
    }
    for (let j = -2; j < 3; j++) {
      let x = j * 1.81
      tree(s, x, h(x, -1.53), -1.53, 0.57 + r() * 0.65, 'bush')
    }
    sail(s, -2.19, 1.45, 0.65, '#dc7632')
  }
  if (i === 1)
    for (let j = 0; j < 5; j++) {
      const x = 0.82 * j - 2,
        z = shore(x) - 0.78
      put(
        'ball',
        j % 2 ? '#d27a3d' : '#459493',
        [x, h(x, z) + 0.103, z],
        [0.229, 0.123, 1.04],
        [0.19, -0.49, 0.02],
      )
      put('ball', '#eedbae', [x, h(x, z) + 0.203, z], [0.178, 0.06, 0.79], [0.19, -0.49, 0.02])
    }
  if (i === 4)
    for (let j = 0; j < 4; j++)
      put(
        'ball',
        j % 2 ? '#eb6331' : '#f6d13d',
        [0.294 * j - 0.68, 0.55, -1.49],
        [0.132, 0.66, 0.036],
        [0.21, 0, -0.23],
      )
  if (i !== 6) sail(s, i === 0 ? -2.53 : 1.74, 2.31 + i * 0.25, 0.54 + i * 0.019, i === 4 ? '#f58634' : pale)
  birds(s, 2.39, 1, 4, 0.46)
  s.frames = [
    [0, 1.06, 0, 10.37, angle, 0.276 + i * 0.026],
    [0, 0.58, 0.44, 5.39, angle - 0.88, 0.112],
    [0, 0.22, 0, 12.5, angle + 0.38, 1.22],
  ]
  s.marks = [
    [1.4, 0.28, shore(1.4)],
    [-1, 1.18, -3.1],
  ]
}
function wetlands(s, i) {
  const { r, put, line } = s,
    forest = i === 5,
    mangrove = i === 6,
    res = i === 7,
    birdsHere = [4, 8, 9].includes(i)
  const w = [2.7, 3.6, 1.26, 2.37, 4, 1.03, 1.71, 5.05, 3.73, 2.82][i]
  function h(x, z) {
    let d = Math.hypot(x * 0.87, z * (i === 1 ? 1.3 : 1.06))
    if (mangrove || forest) d = abs(x + 0.86 * sin(0.86 * z))
    // A long shore with a spit, a broad open lagoon, and narrow reed channels.
    if (i === 4)
      d =
        abs(z + 0.61 * sin(0.88 * x) + 0.55) +
        0.052 * x * x +
        1.85 * exp(-((x + 2.6) ** 2 * 0.76 + (z - 1.9) ** 2 * 0.35))
    if (i === 8) d = abs(z * 0.68 - 0.86 * sin(0.32 * x)) + 0.08 * abs(x)
    if (i === 9)
      d = abs(x + 0.74 * sin(z * 0.74)) + 0.34 * abs(z) + 0.91 * exp(-((x - 1.52) ** 2 + (z + 0.49) ** 2))
    if (res) d = abs(x + sin(z * 0.41) * 1.38) + 0.19 * abs(z) + 1.26 * sin(0.63 * x + 0.28 * z)
    if (i === 0 || i === 1) d = abs(z + 0.58 * sin(x * 0.96) + w * 0.76)
    let n = fb(x * 0.85, z * 0.85)
    return (
      0.68 * smooth((d - w + 0.41 + 0.67 * (n - 0.49)) * 1.47) -
      0.37 +
      0.11 * n +
      (res ? 2.53 : forest || i === 2 ? 1.94 : 0.533) * n * smooth((d - w - 1.03) * 0.49)
    )
  }
  const c = [
    ['#917843', '#d2b557'],
    ['#627734', '#93ae44'],
    ['#675139', '#ac8b53'],
    ['#335633', '#789047'],
    ['#bba560', '#93a047'],
    ['#164226', '#367332'],
    ['#214833', '#648339'],
    ['#36532a', '#6d983f'],
    ['#83744d', '#b1bd6a'],
    ['#6e622f', '#8f9e39'],
  ][i]
  s.surface(39, s.eco ? 84 : 130, h, (x, y, z) => lerp(c[0], c[1], fb(3 * x, 3 * z)), 21)
  water(
    s,
    0,
    res ? '#126b80' : i === 4 ? '#779990' : i === 8 ? '#51959b' : mangrove ? '#295740' : '#476e69',
    47,
    0.02,
  )
  for (let j = 0; j < (forest ? 221 : 108); j++) {
    let x = (r() - 0.5) * 27,
      z = r() * 16.5 - 12
    if (h(x, z) < 0.19 || (z > 0.1 && Math.hypot(x, z) < 10.7) || (forest && abs(x) < 2.66 && z > -3.77))
      continue
    if (birdsHere && abs(x) < 7) continue
    const k = (forest ? 3.2 : i === 1 ? 0.69 : mangrove ? 1.59 : 1.13) * (0.68 + 1.68 * r())
    tree(s, x, h(x, z), z, k, res ? 'pine' : j % 3 ? 'tree' : 'bush', lerp('#163e29', '#799833', r()))
  }
  if (i <= 1) {
    for (let j = 0; j < 2 + i * 2; j++) {
      let x = (j - (1 + i * 2) / 2) * 1.12,
        z = 1.88 + 0.57 * sin(j * 2),
        o = elephant(s, s.scene, j === 1, j * 1.7)
      o.position.set(x, h(x, z), z)
      o.scale.setScalar(j === 1 ? 0.362 : i === 1 ? 0.524 : 0.686)
      o.rotation.y = i === 0 ? 0.16 : 1.44 - j * 0.46
    }
  }
  if (i === 2)
    for (let j = 0; j < 17; j++) {
      let x = 2.1 + r() * 2.87,
        z = -2 - r() * 0.91
      rocky(s, x, h(x, z), z, 0.48 + r() * 1.35, '#826d59', j % 2 ? 1.68 : 0.81)
    }
  if (i === 3 || forest)
    for (let j = 0; j < 32; j++) {
      let a = r() * TAU
      rocky(s, w * cos(a), 0.06, w * sin(a), 0.096 + r() * 0.407, '#524f39')
    }
  if (mangrove)
    for (let d of [-1, 1])
      for (let j = 0; j < 11; j++) {
        let z = -9 + 1.18 * j,
          x = d * 1.81 - 0.86 * sin(0.86 * z)
        tree(s, x, 0.49, z, 2 + r() * 2.8, 'tree', '#38632a')
        for (let l = 0; l < 9; l++)
          line([x, 1.57, z], [x + 0.87 * cos(l * 2.4), -0.12, z + 0.65 * sin(l * 2.4)], 0.06, wood)
      }
  if (birdsHere) {
    for (let j = 0; j < 50; j++) {
      let a = r() * TAU,
        x = w * cos(a),
        z = 0.81 * w * sin(a)
      if (i === 8) {
        x = (r() - 0.5) * 23
        z = (j % 3 === 2 ? 4.7 : -4.39) + sin(0.34 * x) * 1.51
      }
      if (i === 9) {
        z = (r() - 0.5) * 12
        x = (j % 2 ? -1 : 1) * (2.67 - 0.27 * abs(z)) - 0.74 * sin(0.74 * z)
      }
      if (i === 4) {
        x = (r() - 0.5) * 13
        z = (j % 4 === 0 ? 2.88 : -3.95) - 0.61 * sin(0.88 * x)
      }
      if (abs(x) < 1.4 && z > 1.6) continue
      for (let k = 0; k < 12; k++)
        put(
          'leaf',
          lerp('#46641c', '#c6aa51', r()),
          [x + r() * 0.32, 0.26, z + r() * 0.24],
          [0.026, 0.26 + 0.38 * r(), 0.032],
          [r() * 0.63, 0, r() - 0.45],
        )
    }
    for (let j = 0; j < (i === 8 ? 17 : 6); j++) {
      const x = (r() - 0.5) * (i === 8 ? 6.04 : i === 9 ? 2.33 : 4),
        z = (r() - 0.5) * 2.7 - (i === 9 ? 2 : 0),
        c = i === 8 ? '#efc1be' : '#f4eadb'
      line([x, 0, z], [x, 0.38, z], 0.014, '#bd6734')
      put('ball', c, [x, 0.396, z], [0.21, 0.104, 0.1])
      line([x - 0.129, 0.42, z], [x - 0.21, 0.67, z], 0.028, c)
      put('ball', c, [x - 0.21, 0.68, z], [0.069, 0.076, 0.067])
      line([x - 0.231, 0.68, z], [x - 0.37, 0.64, z], 0.027, '#3a2725')
    }
  }
  if (i === 4)
    for (let j = 0; j < 8; j++) {
      const x = -3.54 + j * 0.13
      tree(s, x, 0.21, -2.88 + r(), 0.56 + r() * 1.44, 'bush', '#627b30')
    }
  if (i === 8)
    for (let j = 0; j < 12; j++) {
      const x = -9.8 + j * 1.62
      tree(s, x, 0.14, -7.3 + sin(x), 1.43 + r() * 0.9, 'palm')
    }
  if (i === 9) {
    // Shallow-draught punt and oar above the water.
    let boat = group(s.scene, [0.36, 0.092, 0.47])
    add(boat, s.shapes.ball, s.mat('#843d22', 'wood'), [0, 0, 0], [1.08, 0.198, 0.32])
    add(boat, s.shapes.ball, s.mat('#e1b473', 'wood'), [0, 0.089, 0], [1.03, 0.14, 0.293])
    for (let j = -1; j <= 1; j++)
      add(boat, s.shapes.box, s.mat(wood), [j * 0.36, 0.237, 0], [0.127, 0.04, 0.51])
    add(boat, s.shapes.pole, s.mat('#ab742f'), [-0.3, 0.24, 0.1], [0.034, 1.51, 0.034], [1.18, 0.45, 0])
    s.animate.push((t) => {
      boat.rotation.set(sin(t) * 0.067, 0.69 + 0.052 * cos(t * 0.65), 0.028 * sin(1.31 * t))
      boat.position.y = 0.108 + 0.012 * sin(t)
    })
    for (let j = 0; j < 2; j++) ripple(s, 0.32, 0.02, 0.56, 1.51, j * 0.5)
  }
  if (i === 7 || i === 6) sail(s, -0.12, 0.072, 0.81, i === 7 ? '#f5c95e' : pale)
  if (forest || res) mist(s, 0.19, 37, 0.27)
  if (!forest && !mangrove) birds(s, 2.62, -2, birdsHere ? 15 : 4, 0.69)
  else
    particles(
      s,
      120,
      '#fff8a9',
      0.036,
      (i, t) => [3.3 * sin(i * 145 + t * 0.19), 1.71 + 1.65 * sin(i + t * 0.39), 4 * cos(i * 49)],
      0.65,
    )
  distanceHills(s, res ? 7.2 : 3.4)
  const frames = [
    [0, 1, 1, 8, -0.42, 0.21],
    [0, 1, 1, 9.74, -0.17, 0.31],
    [1, 1, -0.62, 8.17, 0.363, 0.21],
    [0, 0.57, 0, 8, -0.75, 0.32],
    [0, 0.73, 0, 8.3, 0.68, 0.38],
    [0, 1.28, 0, 6.19, 0.04, 0.19],
    [0, 0.85, 0, 6.42, 0.019, 0.187],
    [0, 1.24, -1, 11, 0.574, 0.196],
    [0, 0.49, 0, 7.29, -0.34, 0.112],
    [0, 0.65, 0, 7.34, -0.09, 0.46],
  ]
  s.frames = [frames[i], [0, 0.57, 0.15, 5, -0.083, 0.109], [0, 0.36, 0, 10, 0.57, 1.01]]
  s.marks = [
    [0, 0.36, 0],
    [1.71, 0.76, -1.21],
  ]
}

export function land(s) {
  let i = (arr) => arr.indexOf(s.id)
  if (i(mountains) >= 0) high(s, i(mountains))
  else if (i(coast) >= 0) beach(s, i(coast))
  else if (i(wild) >= 0) wetlands(s, i(wild))
  else if (i(stroll) >= 0) walk(s, i(stroll))
  else architecture(s, i(built))
}

function walk(s, i) {
  const { r, put, line } = s,
    fort = i === 0,
    espl = i === 1,
    lake = i === 2,
    moor = i === 3,
    tea = i === 4,
    palms = i === 5,
    rose = i === 6,
    pond = i === 7,
    park = i === 8
  const width = [1.25, 2.3, 1.52, 1.04, 0.87, 1.75, 1.08, 1.07, 1.83][i]
  const path = (z) =>
    [
      0.04 * z,
      0.075 * z,
      0.62 * sin(z * 0.59),
      1.04 * sin(z * 0.53),
      0.94 * sin(z * 0.62),
      0,
      0.53 * sin(z * 0.86),
      sin(z * 0.46),
      0.62 * cos(z * 0.37),
    ][i]
  const altitude = (z) =>
    fort
      ? 0.93
      : espl
        ? 0.39
        : tea
          ? 1.02 + 0.43 * sin(z * 0.43) - z * 0.117
          : moor
            ? 0.63 + 0.25 * sin(z * 0.74)
            : 0.38
  const h = (x, z) => {
    const d = x - path(z)
    let y = altitude(z),
      delta = 0.155 * noise(x, z)
    if (i <= 2) delta -= 1.7 * smooth((d - width - 0.04) * 1.89)
    else if (pond) delta -= 0.94 * smooth(2.82 - Math.hypot((d - 2.67) * 1.35, z * 0.69))
    else if (moor || tea) delta += 0.64 * fb(x, z) + 0.1 * x
    return y + smooth((abs(d) - width * 0.51) * 1.97) * delta
  }
  s.surface(
    37,
    151,
    h,
    (x, y, z) => {
      let d = abs(x - path(z))
      return lerp(
        lerp(fort ? '#967149' : '#a58760', fort ? '#eacb99' : '#e6c692', noise(x * 13, z * 13)),
        lerp(moor ? '#896239' : '#41672c', moor ? '#cea668' : '#a3bf45', fb(x, z)),
        smooth((d - width * 0.45) * 8),
      )
    },
    25,
  )
  if (i <= 2 || pond) water(s, 0, lake ? '#337481' : pond ? '#518867' : '#146184', 53, 0.035)
  if (fort) {
    const x = 1.67,
      z = -4.92
    put('pole', pale, [x, 1.16, z], [1.06, 2.36, 1.06])
    put('pole', '#fffff2', [x, 3.11, z], [0.56, 3.76, 0.56])
    put('pole', wood, [x, 4.88, z], [0.647, 0.161, 0.647])
    put('pole', '#f6d995', [x, 5.19, z], [0.382, 0.48, 0.382], undefined, 'glow')
    put('cone', '#343d42', [x, 5.61, z], [0.556, 0.437, 0.556])
    line([x, 5.55, z], [x, 6, z], 0.031, wood)
    for (let j = 0; j < 4; j++)
      put('box', '#263636', [x, 1.69 + 0.79 * j, z + 0.523 - j * 0.019], [0.146, 0.294, 0.058])
    for (let j = -8; j < 7; j++) {
      put('box', '#9f8e72', [path(j) + 1.19, 0.674, j], [0.458, 1.449, 1.04], undefined, 'stone')
      lodge(s, -3 + 0.2 * r(), 1.02, j * 2, 0.69)
    }
  } else if (espl) {
    for (let j = 0; j < 23; j++) {
      let x = -5 - r() * 5,
        z = r() * 23 - 13,
        k = 1 + r() * 6
      put('box', j % 2 ? '#9eb1ae' : '#a1aea9', [x, 0.46 + k * 0.5, z], [1.42, k, 1.075])
      for (let a = 0; a < k - 0.35; a += 0.357)
        put('box', '#406570', [x + 0.716, 0.82 + a, z], [0.045, 0.19, 1.07])
    }
    for (let j = 0; j < 5; j++) {
      let g = group(s.scene)
      const kite = add(g, new T.OctahedronGeometry(0.315), s.mat(['#ffc436', '#f36138', '#128d89'][j % 3]))
      kite.scale.set(0.68, 1.28, 0.049)
      for (let k = 1; k < 6; k++)
        add(g, s.shapes.leaf, s.mat(pale), [0.05 * sin(k), -0.28 - 0.088 * k, 0], [0.049, 0.057, 0.023])
      s.animate.push((t) => {
        g.position.set(2.14 + sin(t * 0.68 + j) * 1.36, 3.51 + cos(t * 0.93 + j), -4 + j * 2)
        g.rotation.z = 0.43 * cos(t + j)
      })
    }
  } else if (lake) {
    sail(s, 4, -2, 0.97, '#ffc972')
    sail(s, 3, 2.2, 0.78)
    for (let j = 0; j < 9; j++) {
      let z = j * 1.76 - 7
      rocky(s, 7.1, -0.46, z, 1.51, '#78824b', 0.68)
      lodge(s, 7.1, 0.309, z, 0.6)
    }
  }
  if (i < 3) birds(s, 2.73, -4, 4, 0.6)
  for (let j = 0; j < 130; j++) {
    let x = r() * 21 - 10.5,
      z = r() * 23 - 13,
      d = x - path(z)
    if (
      (z > -0.5 && Math.hypot(x, z) < 10.7 && abs(x) < 8.3) ||
      (i <= 2 && d > 0) ||
      abs(d) < width * 0.56 + 1.57 ||
      (palms && abs(x) < 3.5) ||
      (tea && abs(x) < 5.51) ||
      h(x, z) < 0.16 ||
      espl
    )
      continue
    tree(
      s,
      x,
      h(x, z),
      z,
      moor ? 0.73 * r() + 0.32 : 1.24 + r() * 3.62,
      moor ? 'bush' : lake ? 'pine' : fort ? 'palm' : 'tree',
      lerp('#225328', '#87a445', r()),
    )
  }
  if (tea)
    for (let j = -17; j <= 17; j++)
      for (let k = -12; k < 12; k++) {
        let z = j * 0.544 + 0.23 * sin(k * 0.51),
          x = k * 0.413
        if (abs(x - path(z)) < 0.79) continue
        put(
          'rock',
          lerp('#256921', '#93ba38', r()),
          [x, h(x, z) + 0.15, z],
          [0.327, 0.316, 0.271],
          [0, r(), 0],
          'stone',
        )
      }
  if (palms)
    for (let j = -4; j < 4; j++)
      for (let d of [-1, 1]) tree(s, d * 1.81, h(1.81, j), j * 2.38, 4.55 + 0.43 * r(), 'palm')
  if (rose || pond || park || palms) {
    for (let j = 0; j < (rose ? 200 : 72); j++) {
      let z = 14 * r() - 7,
        d = (r() - 0.5) * 7,
        x = path(z) + d,
        y = h(x, z)
      if (y < 0 || abs(d) < width * 0.61 + 0.27) continue
      let c = [
        ['#fff3b1', '#e983ad'],
        ['#dd376c', '#f7ae39'],
        ['#efebec', '#eb9ac6'],
        ['#f06448', '#f8bb35'],
      ][i - 5][j % 2]
      for (let k = 0; k < 8; k++) {
        let q = x + r() * 0.236,
          p = z + 0.29 * r(),
          b = y + 0.16 + r() * 0.234
        put('leaf', '#397537', [q, y + 0.14, p], [0.124, 0.25, 0.091], [0, k, k * 0.42])
        put('clump', c, [q, b, p], [0.083, 0.093, 0.068])
      }
    }
    if (park) {
      put('pole', '#527d8a', [0, 0.48, -4], [1.32, 0.33, 1.32])
      particles(s, 300, '#cdf5f9', 0.056, (k, t) => {
        const f = (t * 0.92 + 0.618 * k) % 1
        return [f * cos(k * 6.18), 0.65 + 1.68 * sin(f * PI), -4 + f * sin(k * 6.18)]
      })
    }
    if (pond)
      for (let j = 0; j < 58; j++)
        put('ball', '#6c9e41', [2.48 + r() * 1.45, 0.054, r() * 2.66 - 1.32], [0.167, 0.019, 0.149])
  }
  if (moor) meadow(s, 1273, 17, -7, 8, h, (x, y, z) => abs(x - path(z)) < 0.62, 0.37)
  if (tea || moor) mist(s, 0.59, 45, 0.236)
  if ((!fort && !espl) || lake) {
    distanceHills(s, tea ? 7.21 : 5)
    birds(s, 3.4, -4, 4, 0.42)
  }
  const lens = (f) => {
    const z = 5.72 - 10.23 * f,
      x = path(z),
      zz = z - 1.67,
      xx = path(zz)
    // Camera at the path centre looking one step ahead.
    const a = Math.atan2(x - xx, z - zz)
    return [xx, altitude(zz) + 0.88, zz, Math.hypot(x - xx, z - zz), a, 0.106]
  }
  const a = [-0.653, -0.65, -0.82, 0.29, -0.484, 0, 0.52, -0.54, 0.323][i]
  s.frames = [
    [
      i < 3 ? 0.55 : 0,
      fort ? 2.1 : tea ? 1.88 : 1.33,
      fort ? -2.44 : -0.83,
      fort ? 11.3 : 8.66,
      a,
      fort ? 0.154 : moor || tea ? 0.31 : 0.237,
    ],
    lens(0.16),
    [0, 1, 0, 11.36, a + 0.66, 0.84],
  ]
  s.guide = lens
  s.marks = [
    [path(0), altitude(0) + 0.18, 0],
    [fort ? 1.67 : path(-3.26), fort ? 4.9 : altitude(-3.26) + 0.5, fort ? -4.92 : -3.26],
  ]
}
function architecture(s, i) {
  let { put, line, r } = s
  if (i === 3) {
    let h = (x, z) => -2.77 + min(3.12, abs(x) ** 2 * 0.091) + 0.4 * fb(x, z)
    s.surface(32, 87, h, (x, y, z) => lerp('#245127', '#839941', fb(x, z)), 23)
    const arch = new T.Shape()
    arch.moveTo(-0.54, -2.97)
    arch.lineTo(-0.54, 0.1)
    arch.lineTo(0.54, 0.1)
    arch.lineTo(0.54, -2.97)
    arch.lineTo(0.416, -2.97)
    arch.lineTo(0.416, -0.64)
    arch.absarc(0, -0.64, 0.416, 0, PI, false)
    arch.lineTo(-0.416, -2.97)
    arch.closePath()
    const geo = new T.ExtrudeGeometry(arch, {
      depth: 0.63,
      bevelThickness: 0.015,
      bevelSize: 0.014,
      bevelSegments: 2,
    })
    for (let j = -4; j <= 4; j++) {
      add(s.scene, geo, s.mat('#a88e72', 'stone'), [j * 1.08, 1, -0.31])
      for (let k = 0; k < 13; k++) {
        let a = (k / 12) * PI
        put(
          'box',
          k % 2 ? '#896c50' : '#af9475',
          [j * 1.08 + 0.47 * cos(a), 0.36 + 0.47 * sin(a), 0.34],
          [0.125, 0.108, 0.076],
          [0, 0, a + PI / 2],
        )
      }
    }
    put('box', '#bd9b76', [0, 1.094, 0], [12, 0.164, 0.85])
    for (let d of [-1, 1]) put('box', '#45332b', [0, 1.21, 0.194 * d], [15, 0.041, 0.038])
    for (let j = 0; j < 140; j++) {
      let x = r() * 21 - 10.5,
        z = r() * 14 - 10
      if ((z > -0.63 && abs(x) < 4.85) || abs(z) < 1.06) continue
      tree(s, x, h(x, z), z, 1.31 + r() * 2.68, j % 3 ? 'tree' : 'palm')
    }
    const train = group(s.scene, [0, 1.27, 0])
    for (let j = -2; j <= 1; j++) {
      add(
        train,
        s.shapes.box,
        s.mat(j === 1 ? '#bd4429' : '#226090'),
        [j * 1.37, 0.217, 0],
        [1.29, 0.461, 0.51],
      )
      add(train, s.shapes.box, s.mat('#ecdbbe'), [j * 1.37, 0.46, 0], [1.31, 0.072, 0.55])
      for (let k = -2; k <= 2; k++)
        add(train, s.shapes.box, s.mat('#20393d'), [j * 1.37 + k * 0.221, 0.285, 0], [0.16, 0.144, 0.526])
    }
    s.animate.push((t) => (train.position.x = 10 * sin(t * 0.135)))
    s.frames = [
      [0, 0.226, 0, 10.95, 0.491, 0.24],
      [0, 1.33, 0, 5.38, 1.078, 0.133],
      [0, 0, 0, 11, -0.85, 0.788],
    ]
    s.marks = [
      [0.1, 1.51, 0],
      [-2.24, 0.79, 0.28],
    ]
    distanceHills(s, 5.74)
    mist(s, -1.78, 29, 0.39)
    return
  }
  if (i === 4) {
    water(s, 0, '#1b8383')
    put('pole', '#79944d', [0, 0.07, 0], [4.74, 0.61, 4.74])
    for (let j = 0; j < 5; j++) {
      const pt = (a) => [3.42 * sin((a * TAU) / 5), 0.69, 3.42 * cos((a * TAU) / 5)]
      line(pt(j), pt(j + 1), 0.89, '#988876', true, 'stone')
      const [x, , z] = pt(j)
      put('box', '#85735f', [x, 0.67, z], [1.48, 1.21, 1.47], [0, (j * TAU) / 5 + 0.45, 0], 'stone')
      put('box', '#89945e', [x, 1.31, z], [1.41, 0.074, 1.4], [0, (j * TAU) / 5 + 0.45, 0])
      lodge(s, x * 0.48, 0.39, z * 0.48, 0.49)
    }
    sail(s, 4.67, 1, 0.67)
    birds(s, 2, -3, 6, 0.54)
    s.frames = [
      [0, 0.55, 0, 11.01, 0.44, 0.74],
      [0, 1.12, 0, 5.04, 0.39, 0.23],
      [0, 0.53, 0, 12.45, 0, 1.43],
    ]
    s.marks = [
      [0, 1.38, 3.42],
      [0, 0.65, 0],
    ]
    return
  }
  let h = (x, z) => (z > 0 ? 0 : 0.147 * noise(x, z))
  s.surface(
    38,
    70,
    h,
    (x, y, z) => lerp(i === 2 ? '#b29553' : '#74924c', '#d7bd8d', smooth(2.05 - abs(x + 0.17 * z))),
    18,
  )
  const c = [pale, '#aa763e', '#d98b49'][i]
  for (let d of [-1, 1]) {
    lodge(s, d * 2.27, 0, 0.22, i === 2 ? 0.75 : 1.07, c)
    put('box', c, [d * 1.19, 1.126, 0.37], [0.36, 2.25, 0.47], undefined, 'stone')
    for (let j = 0; j < 7; j++) {
      let x = d * (2.97 + j * 0.62)
      line([x, 0, 0.16], [x, 1.024, 0.16], 0.059, wood)
      if (j) line([x, 0.8, 0.16], [x - 0.62 * d, 0.8, 0.16], 0.057, wood)
      tree(s, x, 0, -1.61 - r() * 4, 2.15 + 2 * r(), i === 1 ? 'tree' : i === 0 ? 'palm' : 'bush')
    }
    for (let j = 0; j < 6; j++)
      tree(
        s,
        d * (1.83 + r() * 0.81),
        0,
        1.24 + j * 0.77,
        0.36 + r() * 0.83,
        'bush',
        lerp('#337130', '#659344', r()),
      )
  }
  if (i === 0) {
    for (let j = 0; j < 14; j++) {
      let a = (j * PI) / 13
      put(
        'box',
        '#eee5c8',
        [cos(a) * 1.29, 1.98 + 0.76 * sin(a), 0.365],
        [0.316, 0.271, 0.53],
        [0, 0, a + PI / 2],
      )
    }
    for (let j = -2; j <= 2; j++) put('box', '#285d4c', [j * 0.52, 2.29, 0.674], [0.51, 0.26, 0.077])
  } else if (i === 1) {
    put('cone', '#78412a', [0, 2.55, 0.21], [2.26, 1.16, 1.578], [0, PI * 0.25, 0])
    for (let j = -5; j <= 5; j++) put('box', wood, [j * 0.22, 2.05, 0.641], [0.126, 0.231, 0.21])
  } else {
    for (let y of [1.96, 2.19, 2.42]) line([-1.77, y, 0.41], [1.77, y, 0.41], 0.117, '#593b27')
    for (let j = 0; j < 3; j++) put('box', '#698035', [j * 0.72 - 0.74, 2.19, 0.57], [0.7, 0.49, 0.11])
    put('box', '#ae702f', [0.31, 0.464, -2.6], [1.82, 0.81, 0.965])
    put('box', '#423f37', [0.42, 1.018, -2.6], [1.34, 0.37, 0.95])
    for (let d of [-1, 1]) put('ball', '#222921', [0.31 + d * 0.59, 0.281, -2.05], [0.25, 0.25, 0.106])
  }
  const sign = document.createElement('canvas')
  sign.width = 768
  sign.height = 96
  const ctx = sign.getContext('2d')
  ctx.fillStyle = '#123b31'
  ctx.fillRect(0, 0, 768, 96)
  ctx.fillStyle = '#ffebad'
  ctx.font = 'bold 53px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(['DEHIWALA  ZOO', 'PINNAWALA  ZOO', 'RIDiYAGAMA  SAFARI'.toUpperCase()][i], 384, 67)
  const texture = new T.CanvasTexture(sign)
  texture.colorSpace = T.SRGBColorSpace
  add(
    s.scene,
    new T.BoxGeometry(2.62, 0.341, 0.06),
    new T.MeshBasicMaterial({ map: texture }),
    [0, 2.17, 0.793],
  )

  if (i === 0) {
    for (let j = 0; j < 19; j++)
      for (let d of [-1, 1]) {
        const z = -j * 0.46 + 1.93
        put('box', '#bfab8e', [d * 0.86, 0.105, z], [0.81, 0.071, 0.432], undefined, 'stone')
        if (j % 4 === 0) {
          line([1.62 * d, 0.023, z - 3], [1.62 * d, 1.21, z - 3], 0.033, wood)
          put('ball', '#ffe2a1', [1.62 * d, 1.24, z - 3], [0.095, 0.12, 0.095])
        }
      }
  } else if (i === 1) {
    // Covered walkway, timber balusters and a separate inner pavilion.
    lodge(s, 1.48, 0.12, -5.49, 1.43, '#b47949')
    for (let j = 0; j < 28; j++) {
      const z = 1.95 - j * 0.245
      put('box', '#a97950', [0, 0.116, z], [1.54, 0.061, 0.231], undefined, 'wood')
      if (j % 3 === 0 && j > 10)
        for (let d of [-1, 1]) {
          line([d * 0.78, 0.08, z], [d * 0.78, 0.64, z], 0.034, wood)
          line([d * 0.78, 0.64, z], [d * 0.78, 0.64, z - 0.75], 0.04, wood)
        }
    }
  } else {
    // Viewing platform set back from an illustrated open grass enclosure.
    for (let d of [-1, 1]) {
      for (let j = 0; j < 7; j++) {
        const x = 2.57 * d + d * j * 0.93,
          z = -1.1 - j * 0.92
        line([x, 0, z], [x, 0.84, z], 0.042, wood)
        line([x, 0.65, z], [x + d * 0.93, 0.65, z - 0.92], 0.033, wood)
      }
    }
    for (let x of [3.6, 5.2]) for (let z of [-5, -6.5]) line([x, 0, z], [x, 2.8, z], 0.084, wood)
    put('box', '#cda973', [4.4, 1.8, -5.75], [2.31, 0.14, 2.08])
    put('cone', '#b87a38', [4.4, 3.13, -5.75], [1.89, 0.85, 1.88], [0, PI / 4, 0])
    meadow(s, 430, 16, -11, -2, h, (x, y, z) => abs(x) < 1.86, 0.38)
  }
  for (let j = 0; j < 28; j++) {
    let x = (r() - 0.5) * 16,
      z = -4 - r() * 8
    if (i === 2 && abs(x) < 5.9) continue
    tree(s, x, 0, z, 2.36 + r() * 1.89, i === 2 ? 'bush' : 'tree')
  }
  distanceHills(s, 4)
  birds(s, 3.6, -1.6, 4, 0.45)
  s.frames = [
    [0, 1.35, 0, [7.61, 8, 8.26][i], [0.24, -0.342, 0.11][i], 0.17],
    [0, 1.62, 0, 4.58, -0.21, 0.16],
    [i === 2 ? 2.24 : 0, 0.94, i === 2 ? -4.8 : -3.3, 8.33, [0.39, -0.44, 0.67][i], 0.83],
  ]
  s.marks = [
    [0, 2.31, 0.76],
    [2.36, 1.14, 0.22],
  ]
}

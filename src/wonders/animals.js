import { woodland } from './grove.js'
import {
  T,
  PI,
  TAU,
  abs,
  atan2,
  sin,
  cos,
  pow,
  sqrt,
  min,
  max,
  clamp,
  exp,
  smooth,
  noise,
  fb,
  lerp,
  mix,
  col,
  vec,
  grid,
  add,
  group,
  tree,
  water,
  meadow,
  distanceHills,
  particles,
  mist,
  ripple,
} from './studio.js'
export const species = [
  'elephant',
  'leopard',
  'sloth-bear',
  'spotted-deer',
  'sambar',
  'macaque',
  'crocodile',
  'peafowl',
  'junglefowl',
  'turtle',
  'dolphin',
  'blue-whale',
]
function body(s, parent, profile, c) {
  const path = new T.CatmullRomCurve3(
    profile.map(([x, y, h]) => vec(x, y, h)),
    false,
    'catmullrom',
  )
  const widths = new T.CatmullRomCurve3(
    profile.map(([x, y, h, w]) => vec(x, w, 0)),
    false,
    'catmullrom',
  )
  // Close each end with an extra ring. Even a nose seen head-on should remain opaque.
  const steps = s.eco ? 36 : 54
  return add(
    parent,
    grid(steps + 2, s.eco ? 22 : 36, (u, v) => {
      const t = clamp((u * (steps + 2) - 1) / steps)
      const p = path.getPoint(t)
      if (u === 0 || u === 1) return [p.x, p.y, 0]
      return [p.x, p.y + cos(v * TAU) * p.z, sin(v * TAU) * widths.getPoint(t).y]
    }),
    s.mat(c, 'skin'),
  )
}
function ball(s, parent, c, p, k, rot = [0, 0, 0], m = 'solid') {
  let o = add(parent, s.shapes.ball, s.mat(c, m), p, k)
  o.rotation.set(...rot)
  return o
}
function rig(s, parent, p = [0, 0, 0]) {
  let o = new T.Bone()
  parent.add(o)
  o.position.set(...p)
  return o
}
function flex(s, parent, c, radii, n = 16, rings = 12, ridges = false) {
  if (s.eco && n > 14 && rings < 16) {
    n = Math.ceil(n * 0.76)
    rings = Math.ceil(rings * 0.76)
  }
  const g = grid(n, rings, () => [0, 0, 0]),
    pos = g.attributes.position
  const skin = add(parent, g, s.mat(c, 'skin'))
  skin.frustumCulled = false
  const curve = new T.CatmullRomCurve3(
    radii.map(() => vec()),
    false,
    'catmullrom',
    0.42,
  )
  const axis = vec(),
    v = vec(),
    u = vec(),
    p = vec(),
    last = vec(),
    next = vec(),
    origin = vec(0, 0, 1)
  const shape = (control) => {
    control.forEach((a, i) => curve.points[i].set(...a))
    for (let i = 0; i <= n; i++) {
      const f = i / n,
        k = f * (radii.length - 1),
        j = min(radii.length - 2, Math.floor(k)),
        r =
          mix(radii[j], radii[j + 1], k - j) *
          (ridges ? 1 + smooth(f * 8) * (0.022 * sin(168 * f + 1.1 * sin(18 * f)) + 0.012 * sin(52 * f)) : 1)
      curve.getPoint(f, p)
      curve.getPoint(max(0, f - 0.001), last)
      curve.getPoint(min(1, f + 0.001), next)
      axis.subVectors(next, last).normalize()
      v.crossVectors(axis, origin).normalize()
      u.crossVectors(axis, v).normalize()
      for (let l = 0; l <= rings; l++) {
        const a = (l / rings) * TAU,
          h = r * cos(a),
          w = r * sin(a)
        pos.setXYZ(l * (n + 1) + i, p.x + h * u.x + w * v.x, p.y + h * u.y + w * v.y, p.z + h * u.z + w * v.z)
      }
    }
    pos.needsUpdate = true
    g.computeVertexNormals()
  }
  shape.mesh = skin
  return shape
}
function fixed(s, parent, c, p, r) {
  const f = flex(s, parent, c, r, 14, 8)
  f(p)
  return f.mesh
}
function eye(s, head, p, k, d, phase = 0) {
  let g = rig(s, head, p)
  ball(s, g, '#4a321f', [0, 0, 0], [k, k * 0.78, k], undefined, 'wet')
  ball(s, g, '#080605', [-k * 0.4, 0.1 * k, 0.43 * k * d], [0.67 * k, 0.59 * k, 0.67 * k], undefined, 'wet')
  ball(s, g, '#fff4d5', [-k * 0.64, k * 0.38, d * k * 0.88], [0.22 * k, 0.23 * k, 0.22 * k])
  s.animate.push((t) => {
    g.scale.y = 1 - 0.94 * pow(max(0, cos(t * 1.37 + 1.1 + phase + 0.44 * sin(0.77 * t))), 182)
  })
}
function coat(s, base, type, flank = true) {
  const c = document.createElement('canvas')
  c.width = 768
  c.height = 512
  const ctx = c.getContext('2d'),
    r = s.r
  ctx.fillStyle = base
  ctx.fillRect(0, 0, 768, 512)
  if (type === 'leopard' || type === 'spotted-deer') {
    let grad = ctx.createLinearGradient(0, 0, 0, 512)
    for (const [p, v] of [
      [0, base],
      [0.26, base],
      [0.45, '#ffedca'],
      [0.55, '#ffedca'],
      [0.74, base],
      [1, base],
    ])
      grad.addColorStop(p, v)
    ctx.fillStyle = flank ? grad : base
    ctx.fillRect(0, 0, 768, 512)
    for (let j = 0; j < 16; j++)
      for (let i = 0; i < 22; i++) {
        if (flank && (j === 7 || j === 8)) continue
        let x = (i + 0.1 + r() * 0.75) * 35,
          y = (j + 0.26 + r() * 0.54) * 32,
          k = (r() * 0.7 + 0.55) * (flank ? 1 : 0.68)
        if (type === 'leopard') {
          for (let a = 0; a < 5; a++) {
            let t = a * 1.26 + r() * 0.4
            ctx.fillStyle = '#2b1c12'
            ctx.beginPath()
            ctx.ellipse(
              x + cos(t) * 10 * k,
              y + sin(t) * 8 * k,
              (4 + r() * 3) * k,
              (2 + r() * 2) * k,
              t + PI / 2,
              0,
              TAU,
            )
            ctx.fill()
          }
        } else {
          ctx.fillStyle = '#fff1cf'
          ctx.beginPath()
          ctx.ellipse(x, y, 6 * k, 4.8 * k, 0.3, 0, TAU)
          ctx.fill()
        }
      }
  }
  for (let i = 0; i < 27000; i++) {
    let x = r() * 768,
      y = r() * 512
    ctx.strokeStyle = r() < 0.5 ? '#150d0730' : '#f4d8ba33'
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + r() * 7, y + sin(y * 0.05) * 2)
    ctx.stroke()
  }
  if (type === 'elephant')
    for (let j = 0; j < 490; j++) {
      let x = r() * 768,
        y = r() * 512
      ctx.strokeStyle = '#1a111454'
      ctx.beginPath()
      ctx.moveTo(x, y)
      for (let k = 0; k < 15; k++) {
        x += (r() - 0.5) * 6
        y += r() * 4
        ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
  if (type === 'elephant') {
    // Branching folds and dust on the rough hide, in the same UV frame as its bump map.
    for (let j = 0; j < 78; j++) {
      let x = j * 10
      ctx.strokeStyle = '#201e1e35'
      ctx.lineWidth = 0.85
      ctx.beginPath()
      for (let k = 0; k < 148; k++) {
        const y = k * 3.5
        const vx = x + 7 * sin(y * 0.04 + j * 0.21) + 1.8 * sin(0.19 * y + j * 4.6) + 2.2 * noise(x, y)
        ctx.lineTo(vx, y)
      }
      ctx.stroke()
    }
  }
  if (type === 'elephant') {
    const pixels = ctx.getImageData(0, 0, c.width, c.height)
    for (let y = 0; y < 512; y++)
      for (let x = 0; x < 768; x++) {
        const p = 4 * (y * 768 + x)
        const f = noise(x * 0.118, y * 0.072),
          fold = x * 0.36 + f * 1.1 + 0.59 * sin(y * 0.059) + 0.54 * cos((x + y) * 0.032)
        const vein = sin(fold * 1.98 + cos(y * 0.039)) + 0.3 * sin(0.44 * y + f * 4)
        const shade =
          0.935 +
          (noise(x * 0.017, y * 0.019) - 0.5) * 0.235 +
          0.078 * (f - 0.5) +
          0.032 * vein -
          0.072 * smooth((vein - 0.69) * 2.5)
        for (let j = 0; j < 3; j++) pixels.data[p + j] *= shade
      }
    ctx.putImageData(pixels, 0, 0)
  }
  let map = new T.CanvasTexture(c)
  map.anisotropy = 4
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: type === 'elephant' ? 0.024 : 0.005,
    roughness: 0.88,
    side: T.DoubleSide,
  })
}
function legs(s, root, { height: h, front, back, width, radius, color, kind }) {
  // A soft contact patch remains under each planted foot even in power saver mode.
  const contact = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader:
      'varying vec2 point;void main(){point=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 point;void main(){gl_FragColor=vec4(.058,.032,.009,.31*(1.-smoothstep(.09,.5,length(point-.5))));}',
  })
  const ele = kind === 'elephant',
    hoof = kind === 'spotted-deer' || kind === 'sambar'
  for (let d of [-1, 1])
    for (let j of [0, 1]) {
      if (kind === 'macaque' && d === 1 && !j) continue
      let r = radius * (j ? 1.07 : 1),
        joint = rig(s, root, [j ? back : front, 0, d * width])
      const padded = kind === 'leopard' || kind === 'sloth-bear'
      const leg = flex(
        s,
        joint,
        color,
        [
          r * (ele ? 0.98 : 0.69),
          r * (ele ? 1.31 : 1.31),
          r * (ele ? 1.09 : 0.8),
          r * (ele ? 0.89 : padded ? 0.676 : 0.51),
          r * (ele ? 0.73 : padded ? 0.48 : 0.29),
          r * (ele ? 0.78 : padded ? 0.45 : 0.37),
        ],
        ele ? 27 : 19,
        ele ? 18 : 12,
      )
      const foot = rig(s, joint)
      const shadow = add(joint, new T.PlaneGeometry(4.19 * r, 3.27 * r), contact)
      shadow.rotation.x = -PI / 2
      shadow.receiveShadow = false
      ball(
        s,
        foot,
        hoof ? '#2e241d' : padded ? (kind === 'leopard' ? '#b18759' : '#332923') : color,
        [-0.19 * r, 0.28 * r, 0],
        [
          r * (hoof ? 0.54 : padded ? 0.68 : 0.91),
          r * (hoof ? 0.51 : padded ? 0.37 : 0.43),
          r * (hoof ? 0.39 : padded ? 0.515 : 0.78),
        ],
        [0, 0, 0],
        'skin',
      )
      if (padded)
        for (let i = -1.5; i < 2; i++) {
          const cat = kind === 'leopard',
            tx = -(0.765 - 0.079 * abs(i)) * r
          ball(
            s,
            foot,
            cat ? '#bb905d' : '#392f26',
            [tx, 0.115 * r, 0.249 * r * i],
            [0.29 * r, 0.222 * r, 0.176 * r],
            undefined,
            'fur',
          )
          if (!cat)
            fixed(
              s,
              foot,
              '#ccb795',
              [
                [tx - 0.17 * r, 0.126 * r, 0.25 * r * i],
                [tx - 0.32 * r, 0.12 * r, 0.258 * r * i],
                [tx - 0.49 * r, -0.03 * r, 0.266 * r * i],
              ],
              [0.012, 0.008, 0.001],
            )
        }
      if (ele)
        for (let l = -1; l <= 1; l++)
          ball(
            s,
            foot,
            '#8a7767',
            [-r * (1.04 - 0.1 * abs(l)), 0.17 * r, l * 0.32 * r],
            [r * 0.11, r * 0.154, 0.148 * r],
          )
      // Bake a planted pose once. The body moves around these ground contacts.
      joint.name = 'planted-foot'
      foot.name = 'paw'
      const x = (j ? 0.082 : -0.092) * d * (ele ? 1 : 0.74),
        y = 0
      foot.position.set(x, y + 0.14 * r, 0)
      shadow.position.set(x - 0.086 * r, 0.009, 0)
      shadow.scale.setScalar(1 - 0.56 * smooth(y * 6))
      leg([
        [0, h + r * 1.12, 0],
        [0, h - r * 0.12, 0],
        [(ele ? (j ? -0.068 : 0.036) : j ? -0.14 : 0.083) * h + x * 0.22, h * 0.64 + y * 0.5, 0],
        [(ele ? (j ? 0.039 : 0) : j ? 0.091 : -0.027) * h + x * 0.74, h * 0.432 + y * 0.79, 0],
        [x, 0.169 * h + y, 0],
        [x, y + r * 0.33, 0],
      ])
    }
}
// A chain of fixed length segments avoids the rubber-band effect of lerping two whole poses.
const sip = [0.46, 0.62, 0.56, 0.26, -0.21, -0.86, -1.58, -2.11, -2.7, -3.12, -3.37, -3.79]
const scent = [0.59, 0.92, 1.17, 1.42, 1.65, 1.84, 1.98, 2.18, 2.44, 2.68, 2.67, 2.39]
const toss = [0.68, 1.16, 1.5, 1.81, 2.24, 2.74, 3.2, 3.55, 3.88, 4.24, 4.48, 4.63]
const windowOf = (t, a, b, c, d) => smooth((t - a) / (b - a)) * (1 - smooth((t - c) / (d - c)))
function elephantGesture(t, a, calf, phase) {
  const v = t % 32,
    u = ((a.elapsed?.Drink ?? a.localTime) + phase) % 8
  const tossTime = ((a.elapsed?.['Dust bath'] ?? a.localTime) + phase) % 8
  const drink = a.auto * windowOf(v, 2.8, 5, 7, 9.2) + a.Drink * windowOf(u, 0.6, 2.85, 4.75, 7.38)
  const raise = a.auto * windowOf(v, 11.7, 14, 16.9, 19.8) + a['Smell the air'] * (0.85 + 0.12 * sin(t * 1.32))
  const dust =
    a.auto * windowOf(v, 22.7, 25, 26.3, 29) + a['Dust bath'] * windowOf(tossTime, 1.3, 3.33, 4.73, 7.25)
  const fan =
    a['Ear fan'] + a.auto * (0.2 + 0.78 * windowOf(v, 8, 9, 11, 12) + 0.72 * windowOf(v, 29, 30, 31, 32))
  return { drink, raise, dust, fan, still: a.Rest, shake: (0.75 + 0.25 * sin(t * 1.26)) * (calf ? 1.23 : 1) }
}
export function elephant(s, parent, calf = false, phase = 0) {
  const root = rig(s, parent),
    hide = coat(s, calf ? '#827369' : '#756b65', 'elephant')
  root.name = calf ? 'calf' : 'adult'
  const pose = {}
  s.animate.push((time) => {
    const a = s.motion || {
      auto: 1,
      Drink: 0,
      'Smell the air': 0,
      'Dust bath': 0,
      'Ear fan': 0,
      Rest: 0,
      localTime: time,
    }
    Object.assign(pose, elephantGesture(time + phase, a, calf, phase))
  })
  root.userData.pose = pose
  const torso = body(
    s,
    root,
    [
      [-1.37, 1.78, 0.042, 0.06],
      [-1.27, 1.81, 0.47, 0.5],
      [-1.03, 1.78, 0.69, 0.677],
      [-0.74, 1.78, 0.793, 0.72],
      [-0.39, 1.76, 0.84, 0.754],
      [0.075, 1.74, 0.878, 0.801],
      [0.48, 1.77, 0.86, 0.78],
      [0.917, 1.765, 0.779, 0.686],
      [1.24, 1.736, 0.63, 0.553],
      [1.466, 1.71, 0.39, 0.372],
      [1.53, 1.63, 0.115, 0.134],
      [1.54, 1.63, 0.01, 0.01],
    ],
    hide,
  )
  legs(s, root, {
    height: 1.506,
    front: -0.862,
    back: 0.979,
    width: 0.397,
    radius: 0.295,
    kind: 'elephant',
    color: hide,
  })
  const tail = flex(s, root, hide, [0.054, 0.04, 0.031, 0.022, 0.022, 0.012])
  const tuft = rig(s, root)
  for (let k = 0; k < 6; k++) {
    const x = 0.023 * sin(k * 2.4),
      z = 0.025 * cos(k * 2.4)
    fixed(
      s,
      tuft,
      '#30231b',
      [
        [x * 0.27, 0, z * 0.4],
        [x, -0.096, z],
        [x * 1.62, -0.192 + 0.036 * sin(k), z * 1.4],
      ],
      [0.011, 0.013, 0.001],
    )
  }
  const head = rig(s, root, [-1.066, 1.947, 0])
  head.name = 'head'
  if (calf) head.scale.setScalar(1.105)
  // Double crown, hollow temples and a wider cheek flow into the jaw.
  const skull = body(
    s,
    head,
    [
      [-1.082, 0.082, 0.036, 0.062],
      [-1.046, 0.112, 0.251, 0.245],
      [-0.93, 0.075, 0.424, 0.349],
      [-0.791, 0.075, 0.53, 0.45],
      [-0.632, 0.083, 0.62, 0.516],
      [-0.44, 0.138, 0.66, 0.54],
      [-0.21, 0.128, 0.552, 0.502],
      [0.02, 0.056, 0.43, 0.444],
      [0.26, 0.03, 0.101, 0.132],
    ],
    hide,
  )
  const verts = skull.geometry.attributes.position
  for (let i = 0; i < verts.count; i++) {
    const x = verts.getX(i),
      y = verts.getY(i),
      z = verts.getZ(i)
    const ridge = exp(-((x + 0.564) ** 2) * 16) * smooth((y - 0.34) / 0.38)
    const socket = exp(-((x + 0.79) ** 2 * 62 + (y - 0.07) ** 2 * 76))
    verts.setXYZ(i, x - 0.04 * ridge, y + ridge * (0.109 - 0.148 * exp(-z * z * 58)), z * (1 - 0.092 * socket))
  }
  skull.geometry.computeVertexNormals()
  ball(s, head, hide, [-0.675, -0.257, 0], [0.264, 0.27, 0.296], [0, 0, 0.38])
  fixed(
    s,
    head,
    '#42332c',
    [
      [-0.96, -0.34, -0.215],
      [-0.942, -0.395, 0],
      [-0.96, -0.34, 0.215],
    ],
    [0.01, 0.019, 0.01],
  )
  for (let d of [-1, 1]) {
    const ear = rig(s, head, [-0.493, 0.448, d * 0.427])
    ear.name = 'ear'
    // Asymmetric pinna. A folded leading rim stays attached during the fan.
    const wing = grid(
      s.eco ? 33 : 57,
      s.eco ? 34 : 53,
      (u, v) => {
        const l = sin(PI * v),
          edge = pow(max(0, l), 0.45) * (1.19 - 0.53 * v)
        const fray = 0.012 * sin(87 * v) + 0.008 * sin(140 * v) + 0.016 * sin(39 * v)
        return [
          -0.105 + 0.236 * v * v + u * (edge + fray) - 0.088 * sin(v * PI),
          0.211 - 1.174 * v + 0.106 * sin(u * PI) * cos(v * PI) + 0.032 * sin(6.3 * u + v) * u,
          d *
            (0.003 +
              0.273 * edge * u +
              0.081 * sin(PI * u) +
              0.038 * sin(u * 14 - 2 * v) * l +
              0.044 * sin(17 * v + 2 * u) * u -
              0.034 * cos(PI * v)),
        ]
      },
      (x, y, z, u, v) => {
        const fleck = smooth((noise(x * 63, y * 84) + 0.3 * noise(23 * x, 26 * y) - 0.54) * 4)
        const pigment = smooth((v - 0.61) * 2.1 + (u - 0.69) * 0.71) * (calf ? 0.21 : 0.69)
        return lerp('#675d58', '#cf9680', pigment * fleck).multiplyScalar(
          0.75 + 0.28 * sin(u * PI) + 0.13 * noise(x * 16, y * 17),
        )
      },
      2.6,
    )
    add(ear, wing, s.mat('white', 'ground'))
    const eyeX = -0.806
    // Raised almond-shaped eyelids around a moist iris and a small catch light.
    eye(s, head, [eyeX, 0.064, d * 0.411], calf ? 0.043 : 0.036, d, phase)
    for (const top of [-1, 1]) {
      const lid = [
        [-0.873, 0.045, d * 0.369],
        [-0.824, 0.063 + top * 0.028, d * 0.433],
        [-0.781, 0.069 + top * 0.029, d * 0.441],
        [-0.724, 0.081, d * 0.442],
      ]
      fixed(s, head, top === 1 ? '#594b40' : '#766759', lid, [0.002, 0.011, 0.012, 0.002])
    }
    for (let i = 0; i < 3; i++) {
      const v = 0.138 + i * 0.021
      fixed(
        s,
        head,
        '#655952',
        [
          [-0.928, v, d * 0.34],
          [-0.82, v + 0.008, d * 0.419],
          [-0.746, v + 0.021, d * 0.455],
          [-0.65, v + 0.012, d * 0.495],
        ],
        [0.001, 0.006, 0.005, 0.001],
      )
    }
    if (!calf) {
      ball(s, head, hide, [-0.823, -0.206, d * 0.289], [0.176, 0.143, 0.127], [0, 0, 0.35])
      fixed(
        s,
        head,
        '#e7d4ae',
        [
          [-0.862, -0.225, d * 0.292],
          [-0.991, -0.321, d * 0.314],
          [-1.147, -0.382, d * 0.339],
          [-1.264, -0.365, d * 0.346],
        ],
        [0.059, 0.048, 0.032, 0.004],
      )
    }
    s.animate.push((time) => {
      const t = time + phase,
        beat = t * (calf ? 3.28 : 2.86) + 0.14 * d
      const flap = pow(0.5 + 0.5 * sin(beat + 0.32 * sin(beat * 0.43)), 1.54)
      ear.rotation.y =
        d *
        (-0.229 -
          0.087 * sin(t * 1.27) -
          0.69 * flap * pose.fan -
          0.19 * pow(max(0, cos(t * 1.51 + d * 0.37)), 12))
      ear.rotation.z = -0.066 + 0.055 * cos(beat) * pose.fan
      ear.rotation.x = d * (0.036 * cos(1.58 * t) + 0.098 * pose.fan * sin(beat - 0.6))
    })
  }
  const trunk = flex(
    s,
    head,
    hide,
    [0.2, 0.256, 0.216, 0.19, 0.166, 0.149, 0.135, 0.124, 0.114, 0.101, 0.09, 0.083, 0.074, 0.064],
    s.eco ? 67 : 104,
    s.eco ? 19 : 28,
    true,
  )
  trunk.mesh.name = 'trunk'
  const tip = rig(s, head)
  root.userData.tip = tip
  ball(s, tip, hide, [0, -0.012, 0], [0.064, 0.047, 0.071])
  ball(s, tip, hide, [-0.049, -0.04, 0], [0.023, 0.048, 0.034])
  for (let d of [-1, 1]) ball(s, tip, '#211d1b', [0.003, -0.05, d * 0.026], [0.027, 0.012, 0.019])
  const knots = Array.from({ length: 14 }, () => [0, 0, 0])
  const down = vec(0, -1, 0),
    tangent = vec()
  s.animate.push((time) => {
    const t = time + phase,
      { drink, raise, dust, still } = pose
    const strength = 1 - 0.79 * still,
      idle = 1 - drink - raise - dust
    torso.scale.z = 1 + 0.013 * sin(1.61 * t)
    torso.scale.y = 1 + 0.004 * sin(1.61 * t - 0.36)
    head.rotation.z = 0.015 * sin(1.64 * t) - 0.063 * drink - 0.111 * raise - 0.125 * dust
    head.rotation.y =
      strength * (0.052 * sin(0.99 * t) + 0.026 * cos(1.63 * t)) * (1 - drink) + raise * 0.16 * sin(0.89 * t)
    head.rotation.x = 0.015 * sin(t * 1.13)
    let x = -1,
      y = -0.104,
      z = 0
    knots[0] = [-0.774, 0.249, 0]
    knots[1] = [x, y, z]
    const length = calf ? 0.123 : s.id === 'elephant' ? 0.167 : 0.158
    for (let i = 0; i < 12; i++) {
      const u = i / 11
      const rest =
        0.436 * (1 - u) -
        0.21 * u * u +
        0.211 * sin(1.22 * t - u * 1.92) * u * strength +
        (calf ? 0.48 * cos(t * 1.51) * u * u : 0)
      const angle =
        rest * idle + sip[i] * drink + (scent[i] + 0.13 * sin(t * 2.17 - u * 3.2)) * raise + toss[i] * dust
      const side = (0.166 * idle + 0.082 * raise) * sin(t * 1.36 - u * 1.521) * strength + 0.16 * dust
      tangent.set(-sin(angle) * cos(side), -cos(angle) * cos(side), sin(side))
      x += length * tangent.x
      y += length * tangent.y
      z += length * tangent.z
      const k = knots[i + 2]
      k[0] = x
      k[1] = y
      k[2] = z
    }
    trunk(knots)
    tip.position.set(x, y, z)
    tip.rotation.z = Math.atan2(tangent.x, -tangent.y)
    const wag = (0.26 * sin(t * 1.09) + 0.16 * sin(t * 1.86)) * strength
    tail([
      [1.416, 2.016, 0],
      [1.536, 1.82, 0],
      [1.569, 1.38, wag * 0.31],
      [1.58, 1.06, wag * 0.71],
      [1.576, 0.818, wag],
      [1.56, 0.659, wag * 1.16],
    ])
    tuft.position.set(1.56, 0.659, wag * 1.16)
    tuft.rotation.x = -wag * 0.66
  })
  return root
}

function bushland(s, waterhole = false) {
  const { r, put } = s
  const h = (x, z) =>
    min(0.36, 0.13 * max(0, Math.hypot(x, z) - 4)) * fb(x, z) -
    (waterhole ? 0.52 * smooth((-x - 1.545 + 0.095 * sin(z * 3) + 0.12 * noise(z * 8, x * 3)) * 1.4) : 0)
  s.surface(
    42,
    158,
    h,
    (x, y, z) =>
      lerp(
        lerp('#745033', '#b59969', fb(x * 1.36, z * 1.36)),
        '#819244',
        smooth((Math.hypot(x, z) - 1.75) / 1.91) * (0.4 + noise(x, z) * 0.6),
      ),
    6,
  )
  if (waterhole) water(s, -0.057, '#378688', 28, 0.031, [-6, 0])
  woodland(s, waterhole, h)
  for (let i = 0; i < 112; i++) {
    let x = (r() - 0.5) * 12,
      z = r() * 9 - 5
    if (Math.hypot(x, z) < 2.95 || (z > 2 && abs(x) < 3.5)) continue
    put(
      'boulder',
      lerp('#634e3f', '#948374', r()),
      [x, h(x, z), z],
      [r() * 0.41, 0.12 + r() * 0.21, r() * 0.3],
      [0, x, 0],
      'stone',
    )
  }
  distanceHills(s, 5, -1)
}
export function herd(s) {
  bushland(s, true)
  const { r, put } = s
  const adult = elephant(s, s.scene),
    calf = elephant(s, s.scene, true, 1.63)
  // Ambient occlusion around the body and feet remains in power saver mode.
  for (const [cx, cz, length, width] of [
    [0.31, -0.28, 4.84, 2.07],
    [1.62, 1.08, 2.4, 1.05],
  ]) {
    const o = add(
      s.scene,
      new T.PlaneGeometry(length, width),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader:
          'varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec2 st;void main(){gl_FragColor=vec4(.045,.021,.01,.42*(1.-smoothstep(.12,.5,length(st-.5))));}',
      }),
      [cx, 0.013, cz],
    )
    o.rotation.x = -PI / 2
    o.castShadow = false
  }
  calf.scale.setScalar(0.49)
  adult.position.set(0.35, 0, -0.34)
  calf.position.set(1.61, 0, 1.05)
  for (let j = 0; j < 6; j++) {
    let x = -0.64 + j * 0.69,
      z = 1.48 + (j % 2) * 0.47
    put('ball', '#865f40', [x, 0.007, z], [0.16, 0.01, 0.141])
    for (let i = -1; i <= 1; i++)
      put('ball', '#684934', [x - 0.139, 0.008, z + i * 0.06], [0.034, 0.009, 0.026])
  }
  const tip = vec(),
    rings = Array.from({ length: 3 }, (_, k) => ripple(s, -2.21, -0.009, -0.34, 0.75, k / 3))
  // The ripple follows the articulated tip and fades as the trunk curls up.
  const drops = particles(
    s,
    34,
    '#cdeaff',
    0.026,
    (i, t) => {
      const f = (i * 0.638 + t * 1.37) % 1
      return [
        tip.x - 0.18 * f + 0.036 * sin(i * 2.7),
        tip.y - (tip.y + 0.068) * f * f,
        tip.z + f * 0.08 * sin(i * 7),
      ]
    },
    0.64,
  )
  const seed = Array.from({ length: 240 }, () => [r(), r(), r()])
  let dust = particles(
    s,
    240,
    '#bf8c5f',
    0.19,
    (i, t) => {
      const [x, y, z] = seed[i],
        f = (t * 0.55 + y) % 1
      return [
        tip.x + 2.48 * f + (x - 0.5) * f,
        tip.y + 2.9 * f - 4.42 * f * f + 0.54 * y * f,
        tip.z + (z - 0.5) * (1.5 * f + 0.16),
      ]
    },
    0.16,
  )
  s.animate.push((t, q) => {
    const { dust: toss, drink } = adult.userData.pose
    dust.visible = toss > 0.73
    dust.material.opacity = 0.137 * smooth((toss - 0.73) / 0.24)
    adult.userData.tip.getWorldPosition(tip)
    for (const o of rings) {
      if (tip.y < 0.065) {
        o.position.x = tip.x
        o.position.z = tip.z
      }
      o.material.opacity *= 1 - smooth((tip.y - 0.069) * 2)
    }
    drops.visible = drink > 0.05 && tip.y > 0.091 && tip.y < 1.39 && tip.x < -0.94
  })
  s.frames = [
    [-0.12, 1.17, 0, 7.36, -0.62, 0.155],
    [-1.27, 1.78, -0.32, 4.28, -0.88, 0.096],
    [1.27, 0.65, 0.97, 3.32, -0.27, 0.147],
    [0.25, 0.12, 1.78, 1.98, -0.34, 1.03],
  ]
  s.marks = [
    [-1.16, 2.16, 0.45],
    [-1.67, 1.04, -0.22],
  ]
}

function mammal(s) {
  const type = s.id,
    deer = type === 'spotted-deer' || type === 'sambar',
    stag = type === 'sambar',
    cat = type === 'leopard',
    bear = type === 'sloth-bear',
    monkey = type === 'macaque'
  bushland(s)
  const g = rig(s, s.scene),
    r = s.r,
    tone = cat ? '#bb7c36' : bear ? '#3b3029' : stag ? '#685042' : monkey ? '#826447' : '#b6652c',
    hide = coat(s, tone, type),
    limb = cat || deer ? coat(s, tone, type, false) : hide
  const y = deer ? 1.38 : bear ? 1.02 : cat ? 0.945 : 0.82,
    b = deer ? 0.44 : bear ? 0.66 : cat ? 0.413 : 0.33,
    len = cat ? 1.22 : monkey ? 0.63 : bear ? 1.16 : 1.08
  const torso = body(
    s,
    g,
    [
      [-len, y, 0.02, 0.04],
      [-0.87 * len, y + 0.04, 0.75 * b, 0.62 * b],
      [-0.59 * len, y, b, b * 0.84],
      [-0.18 * len, y - 0.04, b * 0.96, b * 0.8],
      [0.31 * len, y + 0.032, b * (bear ? 1 : 0.78), b * 0.69],
      [0.74 * len, y, b, 0.77 * b],
      [len, y - 0.04, 0.45 * b, 0.46 * b],
      [len * 1.033, y, 0.01, 0.01],
    ],
    hide,
  )
  legs(s, g, {
    height: y - 0.095,
    front: -len * 0.68,
    back: len * 0.74,
    width: b * 0.46,
    radius: bear ? 0.246 : cat ? 0.162 : deer ? 0.123 : 0.118,
    color: limb,
    kind: type,
  })
  const neck = rig(s, g, [-len * 0.68, y, 0])
  const top = deer ? [-0.5, 1, 0] : cat ? [-0.545, 0.237, 0] : monkey ? [-0.36, 0.5, 0] : [-0.65, 0.03, 0]
  fixed(
    s,
    neck,
    limb,
    [[0, 0, 0], [top[0] * 0.52, top[1] * 0.45, 0], top],
    [b * 0.85, b * 0.76, deer ? 0.153 : b * 0.62],
  )
  const head = rig(s, neck, top)
  const snout = monkey ? '#c28e7e' : bear ? '#d0af84' : deer ? tone : '#d8974c'
  const w = cat ? 0.347 : bear ? 0.35 : deer ? 0.234 : 0.274
  ball(
    s,
    head,
    cat ? leopardMask(s) : deer ? tone : hide,
    [0, 0, 0],
    [w * (cat ? 1.07 : 1), w * (bear ? 0.93 : cat ? 0.96 : 1.015), w * (cat ? 1.03 : 0.94)],
    undefined,
    'fur',
  )
  if (cat) {
    ball(s, head, '#b68249', [-0.276, -0.014, 0], [0.145, 0.13, 0.126], [0, 0, 0.21], 'fur')
    ball(s, head, '#f2dec0', [-0.315, -0.193, 0], [0.105, 0.071, 0.129], undefined, 'fur')
    ball(s, head, '#372720', [-0.421, -0.067, 0], [0.044, 0.045, 0.089], [0, 0, 0.12], 'wet')
    ball(s, head, '#70473a', [-0.451, -0.053, 0], [0.016, 0.023, 0.07], undefined, 'wet')
    fixed(
      s,
      head,
      '#241811',
      [
        [-0.455, -0.076, 0],
        [-0.45, -0.116, 0],
        [-0.421, -0.16, 0],
      ],
      [0.01, 0.006, 0.005],
    )
  } else {
    ball(
      s,
      head,
      snout,
      [-w * 0.79, -w * 0.3, 0],
      [w * (deer || bear ? 1.11 : 0.57), w * 0.55, w * 0.64],
      [0, 0, deer ? 0.35 : 0.07],
      'skin',
    )
    const sn = deer || bear ? -1.78 : -1.28
    ball(
      s,
      head,
      monkey ? '#7a4b41' : '#211d1b',
      [w * sn, w * (deer ? -0.51 : -0.24), 0],
      [0.21 * w, 0.21 * w, 0.43 * w],
    )
  }
  for (let d of [-1, 1]) {
    const ear = rig(s, head, [w * 0.24, w * 0.72, w * d * 0.61])
    if (monkey) ear.position.set(-0.04, 0.036, 0.25 * d)
    let earlen = deer ? 0.227 : monkey ? 0.091 : cat ? 0.098 : 0.123
    ball(
      s,
      ear,
      cat ? '#362819' : tone,
      [0, earlen * 0.43, 0],
      [0.076, earlen, cat ? 0.125 : 0.103],
      undefined,
      'skin',
    )
    ball(
      s,
      ear,
      bear ? '#766354' : cat ? '#734731' : '#e2ab88',
      [-0.026, earlen * 0.61, 0],
      [0.059, earlen * 0.75, 0.073],
    )
    s.animate.push((t) => {
      ear.rotation.x = d * (0.62 + 0.43 * pow(max(0, cos(3 * t + d)), 6))
      ear.rotation.z = -0.29
    })
    if (monkey) ball(s, head, '#ae7f6a', [-0.19, 0.034, d * 0.093], [0.134, 0.165, 0.122])
    if (!cat)
      eye(
        s,
        head,
        [
          -w * (monkey ? 1.09 : deer ? 0.614 : 0.792),
          w * (monkey ? 0.25 : 0.159),
          w * d * (monkey ? 0.42 : deer ? 0.723 : 0.539),
        ],
        monkey ? 0.037 : 0.032,
        d,
      )
    if (deer) {
      const points = [
        [0.065, 0.14, 0.083 * d],
        [0.109, 0.47, 0.17 * d],
        [0.19, 0.71, 0.33 * d],
        [0.32, 0.91, 0.396 * d],
      ]
      fixed(s, head, '#9e8158', points, [0.04, 0.035, 0.021, 0.002])
      fixed(
        s,
        head,
        '#ac926c',
        [points[1], [0, 0.59, 0.19 * d], [-0.104, 0.75, 0.23 * d]],
        [0.028, 0.021, 0.001],
      )
      fixed(s, head, '#a4987c', [points[2], [0.063, 0.91, 0.365 * d]], [0.026, 0.002])
    }
    if (deer) {
      const ex = -0.61,
        ez = 0.72
      const rim = (ar) => ar.map(([x, y, z]) => [x * w, y * w, z * w * d])
      fixed(
        s,
        head,
        '#dfbd91',
        rim([
          [ex - 0.17, 0.29, ez - 0.14],
          [ex - 0.04, 0.325, ez + 0.01],
          [ex + 0.09, 0.31, ez + 0.109],
          [ex + 0.22, 0.23, ez + 0.148],
        ]),
        [0.003, 0.021, 0.016, 0.001],
      )
      fixed(
        s,
        head,
        '#302019',
        rim([
          [ex - 0.136, 0.095, ez - 0.045],
          [ex, 0.041, ez + 0.026],
          [ex + 0.11, 0.065, ez + 0.123],
          [ex + 0.2, 0.141, ez + 0.161],
        ]),
        [0.005, 0.009, 0.01, 0.001],
      )
    }
    if (cat) leopardFeatures(s, head, d)
  }
  if (bear || monkey)
    for (let i = 0; i < 95; i++) {
      let a = r() * TAU,
        L = w * (0.45 + r() * 0.32)
      ball(
        s,
        head,
        bear ? '#211d1b' : '#684326',
        [L * cos(a), w * 0.86, sin(a) * L],
        [0.033, 0.059, 0.027],
        [sin(a) * 0.83, 0, -cos(a) * 0.91],
        'fur',
      )
    }
  if (bear) {
    for (const d of [-1, 1])
      fixed(
        s,
        g,
        '#d7b98b',
        [
          [-1.155, y + 0.082, d * 0.287],
          [-1.147, y - 0.087, d * 0.215],
          [-1.086, y - 0.19, 0],
        ],
        [0.026, 0.046, 0.021],
      )
  }
  const tail = flex(s, g, limb, [0.072, 0.062, 0.052, 0.051, 0.047, 0.043, 0.019])
  const course = cat ? 1.19 : deer ? 0.39 : monkey ? 1.52 : 0.16
  s.animate.push((t, q) => {
    const a = s.motion,
      auto = a.auto,
      active = 1 - a.Rest
    const lower = a.Graze || a.Sniff || 0,
      scan = a['Look around'] || a.Listen || 0
    const f = auto * smooth(0.4 + 1.35 * sin(t * 0.69 - 0.4)) + lower * (0.89 + 0.11 * sin(t * 2))
    const listen = (0.26 * auto + 0.72 * scan) * (0.61 * sin(t * 0.73) + 0.39 * sin(t * 1.23))
    const flick = (a['Tail flick'] || 0) + auto * pow(max(0, cos(1.07 * t)), 4)
    torso.scale.y = 1 + 0.007 * cos(t * 2.48)
    torso.scale.z = 1 + 0.016 * cos(t * 2.48 - 0.35)
    neck.rotation.z = deer
      ? 1.81 * f
      : bear
        ? 0.13 + 0.49 * f
        : cat
          ? 0.086 * sin(t * 1.12) * active
          : -0.17 * f
    head.rotation.y = listen + 0.065 * sin(t * 1.47) * active
    head.rotation.z = deer
      ? -0.74 * f + 0.093 + 0.033 * f * sin(t * 5)
      : bear
        ? 0.22 * f + 0.053 * f * sin(t * 6)
        : 0.04 * active * sin(t * 1.15)
    tail(
      Array.from({ length: 7 }, (_, i) => {
        let a = i / 6
        return [
          len * 0.93 + course * (a * 0.73 + 0.095 * sin(a * 5)),
          y + 0.14 - course * (0.61 * sin(a * 2.45) + 0.134 * a * cos(t * 2.5)),
          (0.023 + 0.13 * active) * a * sin(t * 1.4 + a * 3.1) + 0.36 * flick * a * a * a * sin(t * 4 + a * 4),
        ]
      }),
    )
  })
  if (cat) {
    for (let j = 0; j < 55; j++) {
      let x = r() * 2 - 1,
        z = (r() - 0.5) * 0.65
      s.put('boulder', '#756554', [x, -0.155, z], [0.44, 0.182, 0.51], undefined, 'stone')
    }
  }
  if (monkey) {
    fixed(
      s,
      s.scene,
      '#62482f',
      [
        [-3, -0.11, 0],
        [-1, -0.17, 0],
        [0.5, -0.15, 0],
        [2, 0.08, 0],
        [4, 1.1, 0],
      ],
      [0.26, 0.245, 0.203, 0.16, 0.07],
    )
    const arm = flex(s, g, hide, [0.093, 0.067, 0.048, 0.04])
    s.animate.push((t) => {
      let f = smooth(cos(t) * 1.52) * s.motion.auto + (0.95 + 0.05 * sin(4 * t)) * s.motion.Groom
      arm([
        [-0.4, 0.79, 0.15],
        [-0.45, 0.43, 0.29],
        [-0.61 - 0.19 * f, 0.38 + 0.78 * f, 0.28],
        [-0.7, 0.41 + 0.88 * f + 0.044 * sin(t * 8), 0.22],
      ])
    })
  }
  if (stag) mist(s, 0.12, 31, 0.15)
  s.frames = [
    [0, deer ? 1.72 : 0.91, 0, deer ? 6.74 : cat ? 5.24 : bear ? 4.91 : 4.19, -0.45, 0.11],
    [-len * 0.72 + top[0], y + top[1], 0, 2.02, -0.95, 0.074],
    [0, 0.9, 0, 7.15, 0.95, 0.37],
  ]
  s.marks = [
    [-len * 0.63, y + 0.36, 0.19],
    [len * 0.63, y + 0.14, 0.3],
  ]
}
function croc(s) {
  water(s, 0.18, '#637658')
  distanceHills(s)
  const h = (x, z) => 0.53 * smooth((-z - 1.33) * 0.96) * (0.57 + fb(x, z)) - 0.15
  s.surface(34, 77, h, (x, y, z) => lerp('#946a4a', '#707233', fb(x, z)), 20)
  for (let j = 0; j < 41; j++) {
    let x = s.r() * 16 - 8,
      z = -2.7 - s.r() * 5
    tree(s, x, h(x, z), z, s.r() * 2.7 + 0.52)
  }
  const g = rig(s, s.scene)
  g.position.y = 0.104
  const c = '#5b623d'
  body(
    s,
    g,
    [
      [-2.38, 0.128, 0.01, 0.042],
      [-2.28, 0.139, 0.114, 0.205],
      [-1.59, 0.14, 0.119, 0.263],
      [-1.21, 0.21, 0.223, 0.354],
      [-0.78, 0.234, 0.23, 0.374],
      [-0.16, 0.227, 0.305, 0.51],
      [0.45, 0.2, 0.29, 0.45],
      [1.08, 0.183, 0.167, 0.216],
      [1.12, 0.13, 0.02, 0.083],
    ],
    c,
  )
  for (let d of [-1, 1]) {
    fixed(
      s,
      g,
      '#746d47',
      [
        [-2.339, 0.102, 0.044 * d],
        [-2.228, 0.121, 0.186 * d],
        [-1.939, 0.12, 0.211 * d],
        [-1.63, 0.121, 0.23 * d],
        [-1.41, 0.136, 0.281 * d],
        [-1.21, 0.144, 0.3 * d],
      ],
      [0.032, 0.037, 0.039, 0.049, 0.052, 0.022],
    )
    fixed(
      s,
      g,
      '#282918',
      [
        [-2.369, 0.137, 0.056 * d],
        [-2.254, 0.162, 0.197 * d],
        [-1.94, 0.162, 0.228 * d],
        [-1.63, 0.157, 0.258 * d],
        [-1.41, 0.172, 0.329 * d],
        [-1.21, 0.186, 0.349 * d],
      ],
      [0.005, 0.013, 0.011, 0.014, 0.012, 0.001],
    )
    ball(s, g, '#4a4b2f', [-2.216, 0.24, 0.087 * d], [0.087, 0.046, 0.053], undefined, 'skin')
    ball(s, g, '#28261c', [-2.248, 0.271, 0.092 * d], [0.028, 0.016, 0.025])
    fixed(
      s,
      g,
      '#474f2f',
      [
        [-2.201, 0.218, 0.117 * d],
        [-1.77, 0.218, 0.115 * d],
        [-1.542, 0.235, 0.14 * d],
        [-1.312, 0.377, 0.178 * d],
        [-1.04, 0.354, 0.215 * d],
      ],
      [0.008, 0.028, 0.045, 0.067, 0.006],
    )
    for (let i = 0; i < 12; i++) {
      const x = -2.19 + i * 0.066,
        z = d * (0.221 + i * 0.004 + 0.029 * smooth((i - 8) / 3)),
        level = 0.16 + 0.001 * i
      ball(s, g, '#cdc094', [x, level, z], [0.014, i === 3 || i === 9 ? 0.038 : 0.021, 0.009])
    }
    ball(s, g, c, [-1.366, 0.37, 0.204 * d], [0.146, 0.14, 0.109])
    eye(s, g, [-1.437, 0.418, 0.263 * d], 0.055, d)
    for (let x of [-0.72, 0.63])
      fixed(
        s,
        g,
        c,
        [
          [x, 0.2, 0.271 * d],
          [x + 0.22, 0.17, 0.65 * d],
          [x - 0.01, 0.075, 0.82 * d],
          [x - 0.22, 0.043, 0.94 * d],
        ],
        [0.163, 0.139, 0.071, 0.015],
      )
  }
  for (let j = 0; j < 18; j++)
    for (let i = -2; i <= 2; i++)
      ball(
        s,
        g,
        '#3f4830',
        [-0.99 + j * 0.111, 0.514 - (0.095 * abs(j - 9)) / 9 - 0.024 * i * i, i * 0.122],
        [0.088, 0.074, 0.078],
        [0, 0, 0.62],
        'skin',
      )
  let tail = flex(s, g, c, [0.232, 0.181, 0.147, 0.101, 0.074, 0.047, 0.007], 26)
  s.animate.push((t, q) => {
    let a = s.motion.auto * 0.44 + s.motion['Tail sweep']
    tail(Array.from({ length: 7 }, (_, j) => [0.84 + 0.32 * j, 0.165, 0.088 * j * sin(t * 2 - j * 0.51) * a]))
    g.scale.y = 1 + (0.009 + 0.034 * s.motion.Breathe) * sin(t * 1.32)
  })
  for (let i = 0; i < 4; i++) ripple(s, -0.63, 0.194, 0.43, 0.85, i / 4)
  s.frames = [
    [0, 0.22, 0, 5.33, -0.61, 0.43],
    [-1.57, 0.32, 0, 1.69, -0.86, 0.186],
    [0, 0, 0, 5.76, 0.64, 1.18],
  ]
  s.marks = [
    [-1.417, 0.42, 0.28],
    [0.27, 0.49, 0],
  ]
}
function bird(s) {
  bushland(s)
  const peacock = s.id === 'peafowl',
    g = rig(s, s.scene),
    neck = rig(s, g, [-0.22, 0.71, 0]),
    blue = peacock ? '#11529b' : '#be440f'
  const plumage = peacock ? '#254443' : '#582013'
  ball(s, g, plumage, [0, 0.645, 0], [0.55, 0.35, 0.287], undefined, 'fur')
  for (let d of [-1, 1]) {
    for (let j = -1; j <= 1; j++)
      fixed(
        s,
        g,
        '#846638',
        [
          [0, 0.12, d * 0.136],
          [-0.184, 0.019, d * 0.146 + j * 0.058],
        ],
        [0.021, 0.004],
      )
    fixed(
      s,
      g,
      '#88633f',
      [
        [0.085, 0.61, d * 0.131],
        [0.154, 0.32, d * 0.137],
        [0, 0.051, d * 0.136],
      ],
      [0.046, 0.035, 0.027],
    )
    const wing = ball(
      s,
      g,
      peacock ? '#447674' : '#753414',
      [0.074, 0.66, d * 0.21],
      [0.507, 0.219, 0.103],
      [0, 0, 0.19],
      'fur',
    )
    if (!peacock) {
      s.animate.push((t, q) => {
        wing.rotation.x =
          d *
          (0.51 * s.motion.auto * pow(max(0, cos(t * 1.72)), 12) +
            s.motion['Wing stretch'] * (0.64 + 0.26 * sin(t * 2)))
      })
    }
    for (let j = 0; j < 13; j++)
      ball(
        s,
        g,
        lerp('#853e1a', peacock ? '#368079' : '#231316', j / 13),
        [0.174 - j * 0.018, 0.58 + j * 0.021, d * 0.29],
        [0.32, 0.034, 0.029],
        [0, 0, -0.41 + j * 0.026],
      )
  }
  fixed(
    s,
    neck,
    blue,
    [
      [0.032, -0.04, 0],
      [-0.15, 0.22, 0],
      [-0.178, 0.569, 0],
      [-0.215, 0.846, 0],
    ],
    [0.261, 0.191, 0.107, 0.072],
  )
  const head = rig(s, neck, [-0.215, 0.846, 0])
  ball(s, head, blue, [0, 0, 0], [0.17, 0.15, 0.134])
  fixed(
    s,
    head,
    '#d4a456',
    [
      [-0.1, 0, 0],
      [-0.22, -0.02, 0],
      [-0.286, -0.08, 0],
    ],
    [0.071, 0.043, 0.002],
  )
  for (let d of [-1, 1]) {
    ball(s, head, peacock ? '#f9f6e6' : '#c92e16', [-0.034, 0.024, d * 0.118], [0.113, 0.044, 0.021])
    eye(s, head, [-0.052, 0.043, d * 0.13], 0.029, d)
  }
  for (let i = -3; i <= 3; i++) {
    let p = [0.079 + i * 0.036, peacock ? 0.353 : 0.19, 0.014 * i]
    if (peacock) fixed(s, head, '#1d3743', [[0.045, 0.093, 0], p], [0.009, 0.004])
    ball(s, head, peacock ? '#257d99' : '#e3321f', p, [0.031, 0.063, 0.035])
  }
  if (!peacock) {
    ball(s, head, '#ffa923', [0, 0.17, 0.036], [0.094, 0.06, 0.026])
    ball(s, head, '#b22817', [-0.084, -0.164, 0], [0.05, 0.115, 0.062])
  }
  const feathers = []
  for (let i = 0; i < (peacock ? 56 : 13); i++) {
    let tier = peacock ? i % 3 : 0,
      a = (i / (peacock ? 55 : 12) - 0.5) * (peacock ? 2.85 : 0.73),
      h = peacock ? 2.24 - tier * 0.37 + 0.16 * s.r() : 0.76 + 0.51 * s.r()
    const f = rig(s, g, [0.341, 0.716, 0])
    ball(
      s,
      f,
      peacock ? lerp('#20594c', '#729043', s.r()) : lerp('#16444a', '#0d2125', s.r()),
      [0, h * 0.5, 0],
      [0.029, h * 0.526, 0.112],
    )
    if (peacock) {
      for (let [c, w, b] of [
        ['#c69a41', 0.082, 0.032],
        ['#10a59e', 0.067, 0.039],
        ['#153475', 0.048, 0.051],
      ]) {
        ball(s, f, c, [-b, h * 0.91, 0], [0.015, w * 1.25, w])
      }
    }
    feathers.push({ f, a, tier })
  }
  s.animate.push((t, q) => {
    let open =
      s.motion.auto * (0.17 + 0.83 * smooth((sin(t * 0.64) + 0.49) * 0.86)) +
      (s.motion.Display || 0) * (0.97 + 0.03 * sin(3 * t))
    for (let { f, a, tier } of feathers) {
      f.rotation.order = 'ZXY'
      f.rotation.x = a * (peacock ? open : 0.47)
      f.rotation.z = peacock ? -1.48 + 1.18 * open + 0.042 * tier : -0.99 + sin(2 * t) * 0.081 + a * 0.52
    }
    const peck = (s.motion.Peck || 0) + s.motion.auto * smooth(0.4 + sin(t * 0.63))
    neck.rotation.z = peacock ? 0.06 * sin(t * 1.51) : 1.69 * pow(max(0, sin(t * 3.34)), 3) * peck
    head.rotation.y = sin(t * 1.74) * (0.07 + 0.21 * s.motion.auto + 0.51 * (s.motion['Look around'] || 0))
  })
  s.frames = [
    [0, peacock ? 1.47 : 0.86, 0, peacock ? 5.32 : 3.43, peacock ? -1.37 : -0.48, 0.088],
    [-0.42, 1.444, 0, 1.51, -0.67, 0.126],
    [0, 1, 0, 5.75, 0.98, 0.37],
  ]
  s.marks = [
    [-0.39, 1.54, 0.056],
    [0.44, 1.18, 0.13],
  ]
}
function marine(s) {
  const { r, put } = s,
    whale = s.id === 'blue-whale',
    turtle = s.id === 'turtle'
  const dark = whale ? '#082943' : '#0b6979'
  s.animate.push(() => {
    s.scene.fog.color.set(dark)
    s.scene.fog.density = whale ? 0.098 : 0.073
    s.uniforms.horizon.value.set(dark)
    s.uniforms.zenith.value.set('#176689')
    s.uniforms.sunColor.value.multiplyScalar(0.2)
    s.hemi.color.set('#bdfeff')
  })
  if (turtle) {
    s.surface(
      34,
      78,
      (x, z) => -1.15 + 0.59 * fb(x, z),
      (x, y, z) => lerp('#6c8272', '#d2c897', fb(x, z)),
      18,
    )
    for (let i = 0; i < 280; i++) {
      let a = r() * TAU,
        d = 2 + r() * 9,
        x = sin(a) * d,
        z = cos(a) * d
      if (z > 1.2 && d < 6) continue
      put('rock', '#566651', [x, -0.81, z], [0.45, 0.42, 0.32])
      const c = lerp('#923f40', '#d7b564', r())
      for (let j = 0; j < 9; j++)
        put(
          'pole',
          c,
          [x + r() * 0.26, -0.47 + r() * 0.21, z + r() * 0.26],
          [0.057, 0.53, 0.062],
          [r() - 0.53, 0, r() - 0.4],
        )
    }
  }
  const rays = particles(
    s,
    350,
    '#c3fcff',
    0.026,
    (i, t) => [7 * sin(433 * i + 0.047 * t), -3 + ((i * 0.73 + t * 0.081) % 8), 7 * sin(i * 7.11)],
    0.43,
  )
  function swim(size, p, delay) {
    const g = rig(s, s.scene)
    g.scale.setScalar(size)
    const c = whale ? '#43718a' : turtle ? '#92743c' : '#477182'
    if (turtle) {
      ball(s, g, '#dcc789', [0, -0.066, 0], [0.974, 0.193, 0.77])
      ball(s, g, '#544422', [0, 0.056, 0], [0.99, 0.372, 0.76], undefined, 'stone')
      for (let i = -2; i < 3; i++)
        for (let j = -1; j <= 1; j++) {
          let x = i * 0.336,
            z = j * 0.399,
            y = 0.068 + 0.365 * sqrt(max(0, 1 - (x * x + z * z * 1.79)))
          ball(
            s,
            g,
            lerp('#3b4017', '#b08740', r()),
            [x, y, z],
            [0.236, 0.044, 0.237],
            [-z * 0.81, 0, -x * 0.55],
            'skin',
          )
        }
      ball(s, g, c, [-1.01, 0.012, 0], [0.337, 0.203, 0.216], undefined, 'stone')
    } else {
      body(
        s,
        g,
        whale
          ? [
              [-2.53, 0.011, 0.032, 0.05],
              [-2.17, 0.06, 0.289, 0.424],
              [-1.5, 0.02, 0.44, 0.515],
              [-0.6, 0, 0.508, 0.579],
              [0.23, 0.04, 0.447, 0.482],
              [1.26, 0.038, 0.217, 0.224],
              [1.66, 0.043, 0.116, 0.136],
            ]
          : [
              [-1.91, -0.044, 0.038, 0.055],
              [-1.53, -0.029, 0.092, 0.121],
              [-1.35, 0.061, 0.226, 0.194],
              [-0.68, 0.024, 0.358, 0.321],
              [0.03, 0, 0.313, 0.273],
              [1, 0.025, 0.124, 0.13],
              [1.31, 0, 0.111, 0.122],
            ],
        c,
      )
      ball(
        s,
        g,
        '#c4d9dc',
        [-0.59, whale ? -0.267 : -0.22, 0],
        [whale ? 1.35 : 1.01, whale ? 0.245 : 0.125, whale ? 0.398 : 0.225],
      )
      fixed(
        s,
        g,
        c,
        [
          [0.28, 0.236, 0],
          [0.409, 0.511, 0],
          [0.699, 0.804, 0],
        ],
        [0.19, 0.126, 0.013],
      ).scale.z = 0.27
      if (whale)
        for (let j = 0; j < 10; j++)
          fixed(
            s,
            g,
            '#789cae',
            [
              [-2.16, -0.178, (j - 5) * 0.05],
              [-1.4, -0.401, (j - 5) * 0.068],
              [-0.49, -0.496, (j - 5) * 0.077],
            ],
            [0.015, 0.019, 0.005],
          )
    }
    const fin = [],
      tail = rig(s, g, [whale ? 1.42 : 1.181, 0.03, 0])
    for (let d of [-1, 1]) {
      eye(
        s,
        g,
        turtle ? [-1.174, 0.06, 0.174 * d] : whale ? [-1.72, -0.02, 0.483 * d] : [-1.292, 0.056, 0.22 * d],
        turtle ? 0.047 : 0.036,
        d,
      )
      const a = rig(s, g, [turtle ? -0.415 : -0.79, -0.092, (turtle ? 0.535 : whale ? 0.4 : 0.235) * d])
      ball(
        s,
        a,
        c,
        [0.297, 0, 0.469 * d],
        [turtle ? 0.213 : 0.139, 0.059, turtle ? 0.767 : 0.69],
        [0, d * 0.61, 0],
        'skin',
      )
      fin.push([a, d])
      if (turtle) ball(s, g, c, [0.85, -0.114, d * 0.42], [0.413, 0.094, 0.163], [0, -d * 0.37, 0])
      else
        ball(
          s,
          tail,
          c,
          [whale ? 0.81 : 0.69, 0, d * 0.373],
          [0.214, 0.071, whale ? 0.719 : 0.562],
          [0, d * 0.62, 0],
        )
    }
    if (!turtle)
      fixed(
        s,
        tail,
        c,
        [
          [0.015, 0, 0],
          [0.35, 0, 0],
          [0.68, 0, 0],
        ],
        [0.155, 0.115, 0.062],
      )
    s.animate.push((t, q) => {
      const v = t + delay,
        f = 0.08 + 0.64 * s.motion.auto + (s.motion['Flipper stroke'] || s.motion['Tail sweep'] || 0) * 0.92,
        w = sin(v * (whale ? 1.24 : 2.25)) * f
      const surface = turtle ? 0 : pow(max(0, sin(0.67 * v)), 4) * (s.motion.auto + s.motion.Surface)
      g.position.set(p[0], p[1] + 0.126 * w + 0.76 * surface, p[2])
      g.rotation.z = 0.073 * w - 0.32 * cos(0.67 * v) * surface
      g.rotation.y = sin(0.55 * v) * (0.071 * s.motion.auto + 0.51 * (s.motion.Turn || 0))
      for (let [a, d] of fin) a.rotation.x = d * (0.16 + (turtle ? 0.64 : 0.165) * w)
      tail.rotation.z = w * 0.57
    })
  }
  swim(1, [0, 0, 0], 0)
  if (!whale && !turtle) {
    swim(0.69, [0.87, -0.52, -1.72], 2)
    swim(0.81, [-1.23, 0.34, -3.18], 3.2)
  }
  const sea = water(s, turtle ? 3.1 : 1.01, turtle ? '#248994' : '#2b708a', 65, 0.07)
  if (!turtle) {
    sea.material.transparent = true
    sea.material.fragmentShader = sea.material.fragmentShader.replace('vec4(a,1.)', 'vec4(a,.61)')
    const blow = particles(
      s,
      110,
      '#e1f9ff',
      0.067,
      (i, t) => [-1.36 + sin(i * 43) * 0.21, 1.01 + ((i * 0.53 + t * 2) % 1.12), 0.22 * cos(i * 2)],
      0.38,
    )
    s.animate.push((t, q) => {
      blow.visible = whale && sin(0.67 * t) > 0.978 && s.motion.Surface + s.motion.auto > 0.8
    })
  }
  s.frames = [
    [0, 0.09, 0, turtle ? 4.55 : 6.56, -0.49, turtle ? 0.43 : -0.104],
    [-1, 0.06, 0.04, turtle ? 2.09 : 3.64, -0.8, 0.02],
    [0, 0.21, 0, 7.3, 0.65, turtle ? 0.55 : 0.19],
  ]
  s.marks = [
    [-1, 0.18, 0.27],
    [0.47, 0.18, 0.57],
  ]
}
export function animal(s) {
  const i = species.indexOf(s.id)
  if (!i) herd(s)
  else if (i < 6) mammal(s)
  else if (i === 6) croc(s)
  else if (i <= 8) bird(s)
  else marine(s)
}

// Sphere seam follows the muzzle. Mirror cheek markings over the bridge.
function leopardMask(s) {
  const c = document.createElement('canvas')
  c.width = 768
  c.height = 384
  const ctx = c.getContext('2d'),
    grad = ctx.createLinearGradient(0, 0, 0, 384)
  for (const [v, color] of [
    [0, '#925425'],
    [0.26, '#aa692d'],
    [0.49, '#cc8a44'],
    [0.6, '#e0b778'],
    [0.67, '#edd5ac'],
    [0.83, '#ddbd91'],
    [1, '#836442'],
  ])
    grad.addColorStop(v, color)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 768, 384)
  for (let i = 0; i < 30000; i++) {
    let x = s.r() * 768,
      y = s.r() * 384
    ctx.fillStyle = i % 2 ? '#70371a25' : '#f7dbb224'
    ctx.fillRect(x, y, 1, 2 + s.r() * 4)
  }
  for (const d of [1, -1]) {
    ctx.save()
    if (d < 0) {
      ctx.translate(768, 0)
      ctx.scale(-1, 1)
    }
    for (let i = 0; i < 18; i++)
      for (let j = 0; j < 13; j++) {
        const x = 7 + 21 * i + s.r() * 14,
          y = 36 + j * 19 + s.r() * 14
        if (y > 258 || (x < 106 && y > 126 && y < 226) || (x < 51 && y > 115)) continue
        const r = (0.56 + s.r() * 0.75) * (x < 108 ? 4 : 6)
        ctx.fillStyle = s.r() > 0.5 ? '#402112' : '#29190f'
        ctx.beginPath()
        ctx.ellipse(x, y, r * 1.26, r * 0.8, s.r() * 2.5, 0, TAU)
        ctx.fill()
      }
    for (const [x, y, a, b, r, col] of [
      [68, 157, 35, 11, -0.14, '#ebc589'],
      [60, 177, 33, 16, -0.19, '#49311c'],
      [65, 195, 23, 7, -0.18, '#fce5bc'],
      [39, 191, 4, 22, 0.46, '#482e18'],
      [85, 182, 12, 3, -0.32, '#321c0e'],
    ]) {
      ctx.fillStyle = col
      ctx.beginPath()
      ctx.ellipse(x, y, a, b, r, 0, TAU)
      ctx.fill()
    }
    ctx.restore()
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.003, roughness: 0.96 })
}
function leopardFeatures(s, head, d) {
  const lid = rig(s, head, [-0.31, 0.045, 0.174 * d])
  lid.rotation.y = d * 0.43
  lid.rotation.x = -d * 0.18
  ball(s, lid, '#211810', [-0.007, 0, 0], [0.037, 0.039, 0.063])
  ball(s, lid, '#b98b43', [-0.026, 0.002, 0], [0.026, 0.032, 0.037], undefined, 'wet')
  ball(s, lid, '#19110c', [-0.043, 0.002, 0], [0.014, 0.024, 0.019], undefined, 'wet')
  ball(s, lid, '#fcf8e8', [-0.055, 0.015, 0.009 * d], [0.004, 0.005, 0.005])
  s.animate.push((t) => {
    lid.scale.y = 1 - 0.94 * pow(max(0, cos(t * 1.37 + 1.1 + 0.44 * sin(0.77 * t))), 182)
  })
  ball(s, head, '#edd0a0', [-0.33, -0.128, 0.087 * d], [0.113, 0.074, 0.116], [d * 0.24, 0, 0.18], 'fur')
  ball(s, head, '#160f0d', [-0.456, -0.065, 0.05 * d], [0.011, 0.013, 0.024], [d * 0.32, 0, 0])
  fixed(
    s,
    head,
    '#281912',
    [
      [-0.431, -0.151, 0.008 * d],
      [-0.415, -0.185, 0.104 * d],
      [-0.361, -0.19, 0.156 * d],
      [-0.275, -0.161, 0.229 * d],
    ],
    [0.004, 0.007, 0.007, 0.001],
  )
  for (let i = 0; i < 12; i++) {
    const dx = (i % 4) * 0.022 - 0.071,
      dy = (Math.floor(i / 4) - 1) * 0.022
    const z = 0.087 + 0.115 * sqrt(max(0, 1 - (dx / 0.113) ** 2 - ((dy - 0.18 * dx + 0.024) / 0.076) ** 2))
    ball(s, head, '#51311f', [-0.33 + dx, -0.128 + dy, z * d], [0.005, 0.005, 0.006])
  }
  for (let i = 0; i < 6; i++)
    fixed(
      s,
      head,
      '#f3e3c8',
      [
        [-0.383, -0.134, 0.174 * d],
        [-0.445, -0.133 + i * 0.009, 0.255 * d],
        [-0.49, -0.18 + i * 0.026, (0.34 + i * 0.011) * d],
      ],
      [0.0018, 0.0014, 0.00045],
    )
}

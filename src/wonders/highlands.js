import { pour, escarpment, currents } from './rapids.js'
import { grove } from './grove.js'
import {
  T,
  atan2,
  PI,
  TAU,
  sin,
  cos,
  abs,
  pow,
  sqrt,
  exp,
  max,
  min,
  clamp,
  noise,
  fb,
  lerp,
  mix,
  smooth,
  grid,
  col,
  add,
  group,
  tree,
  water,
  distanceHills,
  mist,
  ripple,
  particles,
} from './studio.js'
export function peak(s) {
  const { r, put, line } = s
  const path = (t) => {
    const a = 1.5 - 0.94 * t + 0.22 * sin(t * 17) + t * 0.47 * sin(t * 8),
      d = 5.93 * (1 - t) + 0.47
    return [d * cos(a), d * sin(a)]
  }
  function h(x, z) {
    const d = Math.hypot(x, z),
      a = Math.atan2(z, x)
    const face = 0.45 * noise(x * 2, z * 2) + 0.4 * noise(x * 4, z * 4) + 0.15 * noise(x * 15, z * 15) - 0.46
    const rib = 0.45 * cos(a * 5 + d * 0.8) + 0.32 * sin(a * 9 - d * 0.39) + 0.23 * sin(a * 16 + d * 1.7)
    return (
      5.22 -
      smooth((d - 0.44) / 0.6) * 0.33 -
      4.95 * (1 - exp(-max(0, d - 0.53) * 0.32)) +
      smooth((d - 0.5) * 3) * (face * 0.75 + rib * 0.41) -
      0.05 * d
    )
  }
  s.surface(
    18,
    s.eco ? 118 : 205,
    h,
    (x, y, z) => {
      let f = fb(x * 3, z * 3)
      return lerp(
        lerp('#1b382d', '#7d9e44', f),
        '#726657',
        smooth(0.26 + sin(atan2(z, x) * 10 + y) * 0.23 + f * 0.33 + y * 0.08 - 0.5),
      )
    },
    24,
  )
  for (let i = 0; i < (s.eco ? 1080 : 3700); i++) {
    let a = TAU * r(),
      d = 0.63 + pow(r(), 0.74) * 6.9,
      x = cos(a) * d,
      z = sin(a) * d,
      y = h(x, z)
    let k = 0.049 + r() * 0.122,
      rock = noise(x * 1.14, z * 1.14) > 0.66
    put(
      s.eco ? 'clump' : rock ? 'boulder' : 'rock',
      rock ? lerp('#4c4340', '#8e7c62', r()) : lerp('#142e20', '#557539', r()),
      [x, y + 0.026, z],
      [k * 1.28, k * (rock ? 2.3 : 1.16), k],
      [r(), a, r()],
      'stone',
    )
  }
  let last
  const track = []
  for (let j = 0; j <= 184; j++) {
    let t = j / 184,
      [x, z] = path(t),
      y = h(x, z) + 0.168
    track.push([x, y, z])
  }
  for (let j = 0; j < track.length; j++) {
    let [x, y, z] = track[j],
      ahead = track[min(184, j + 1)],
      a = atan2(ahead[0] - x, ahead[2] - z)
    const yy = (track[max(0, j - 1)][1] + y + ahead[1]) / 3
    put('box', '#8a7961', [x, yy, z], [0.134, 0.053, 0.129], [0, a, 0], 'stone')
    if (j % 3 === 0) {
      let p = [x + 0.064 * cos(a), yy + 0.145, z - 0.064 * sin(a)]
      line([x, yy, z], p, 0.009, '#766a59')
      put('ball', '#ffdf7c', p, [0.026, 0.027, 0.026], undefined, 'glow')
      if (last) line(last, p, 0.006, '#ffb950', false, 'glow')
      last = p
    }
  }
  put('box', '#a99470', [0, 5.2, 0], [1, 0.143, 0.87], undefined, 'stone')
  for (let i = 0; i < 4; i++) {
    const x = i === 0 ? -0.14 : i === 1 ? 0.3 : i === 2 ? 0.17 : -0.36,
      z = i === 0 ? -0.06 : i === 1 ? 0.16 : i === 2 ? -0.25 : 0.25,
      k = i === 0 ? 0.38 : 0.21
    put('box', '#eee0bc', [x, 5.27 + k * 0.21, z], [k, k * 0.42, k * 0.68])
    for (let j = 0; j < (i === 0 ? 2 : 1); j++) {
      put(
        'cone',
        '#703025',
        [x, 5.27 + k * (0.61 + j * 0.31), z],
        [k * (0.88 - 0.24 * j), k * 0.54, k * (0.75 - 0.18 * j)],
        [0, PI / 4, 0],
      )
    }
    for (let j = -1; j <= 1; j++)
      put(
        'box',
        '#ffc357',
        [x + j * k * 0.26, 5.27 + k * 0.19, z + k * 0.35],
        [k * 0.13, k * 0.19, 0.012],
        undefined,
        'glow',
      )
  }
  for (let j = 0; j < 14; j++) {
    let x = j * 0.073 - 0.48
    line([x, 5.26, 0.42], [x, 5.38, 0.42], 0.011, '#ece5ce')
    put('ball', '#ffe899', [x, 5.38, 0.42], [0.015, 0.016, 0.015], undefined, 'glow')
  }
  line([-0.38, 5.22, 0], [-0.38, 5.94, 0], 0.008, '#443f31')
  put('box', '#e1a03a', [-0.3, 5.85, 0], [0.16, 0.08, 0.014])
  distanceHills(s, 5.5, -1.69)
  mist(s, 0.66, 82, 0.84)
  s.scene.fog.density = 0.028
  // A tapered penumbra across the mist, aligned opposite the solar azimuth.
  let shadow = add(
    s.scene,
    grid(
      20,
      60,
      (u, v) => [(u - 0.5) * (6.52 * (1 - v) + 0.014), 0, v * 22],
      (x, y, z, u, v) => col('#1c2334'),
    ),
    new T.MeshBasicMaterial({
      color: '#263249',
      transparent: true,
      opacity: 0.45,
      side: T.DoubleSide,
      depthWrite: false,
    }),
    [0, 2.26, 0],
  )
  shadow.renderOrder = 2
  shadow.rotation.y = PI
  s.animate.push(() => {
    let d = s.uniforms.lightDir.value
    shadow.rotation.y = atan2(-d.x, -d.z)
    shadow.scale.z = clamp(0.105 / max(0.04, d.y), 0.05, 1.32)
    shadow.material.opacity = 0.287 * smooth((d.y + 0.01) * 18) * smooth((0.36 - d.y) * 5)
  })
  s.frames = [
    [0, 2.95, 0, 11.4, 0, 0.12],
    [0.58, 3.99, 0.8, 4.55, 0.46, 0.23],
    [0, 5.39, 0, 2.05, -0.25, 0.3],
    [-1.55, 2.77, 4, 13.9, 2.68, 0.63],
  ]
  s.marks = [
    [0.6, 3.36, 1.37],
    [-1.27, 2.24, 0.93],
    [0, 5.71, 0],
  ]
  s.guide = (u) => {
    let f = smooth(u),
      [x, z] = path(0.12 + 0.88 * f)
    return [
      x * (1 - f * 0.8),
      h(x, z) + 0.67,
      z * (1 - f * 0.8),
      mix(5.4, 2.7, sin(f * 2.4)),
      mix(0.72, -0.49, f),
      mix(0.09, 0.29, f),
    ]
  }
}
export const falls = {
  bambarakanda: [6.4, 0.54, [[1, 0, 0, 0.92]], 1.25, 1.02, 0.14],
  diyaluma: [
    5.4,
    1.25,
    [
      [0.27, -0.74, 0.41, 0.69],
      [0.26, -0.31, 0.45, 0.95],
      [0.47, 0.03, 0.4, 1.03],
    ],
    1.18,
    1.35,
    -0.19,
  ],
  ravana: [
    4.45,
    1.54,
    [
      [0.21, -0.49, 0.52, 0.48],
      [0.15, -0.32, 0.69, 0.77],
      [0.25, 0.2, 0.71, 1.13],
      [0.17, -0.37, 0.71, 0.72],
      [0.22, -0.14, 0.89, 1.23],
    ],
    1.23,
    2.2,
    0.17,
  ],
  dunhinda: [4.36, 1.22, [[1, 0, 0, 1]], 1.98, 1.2, -0.25],
  'st-clairs': [
    3.02,
    3.23,
    [
      [0.4, 0.14, 0.67, 0.87],
      [0.24, 0.03, 0.5, 0.95],
      [0.36, -0.54, 0.76, 1.28],
    ],
    1.41,
    1.41,
    0.04,
  ],
  devon: [
    5.5,
    0.94,
    [
      [0.65, 0.46, 0.09, 0.83],
      [0.23, 0.03, 0.61, 1.22],
      [0.12, -0.31, 0.58, 1.57],
    ],
    1.12,
    1.56,
    0.31,
  ],
  bopath: [
    4.56,
    1,
    [
      [0.35, 0, 0.08, 0.59],
      [0.27, -0.07, 0.49, 2.23],
      [0.38, 0.06, 0.61, 1.17],
    ],
    1.54,
    1.15,
    0.03,
  ],
  aberdeen: [
    5.19,
    1.47,
    [
      [0.81, -0.23, 0.18, 0.86],
      [0.19, 0.13, 0.73, 1.39],
    ],
    1.04,
    1.47,
    -0.38,
  ],
}
// A seeded illustration for lesser-known falls. No surveyed dimensions are implied.
function illustration(s) {
  const r = s.r,
    steps = 1 + Math.floor(r() * 3)
  const splits = Array.from({ length: steps }, () => 0.33 + r())
  const sum = splits.reduce((a, b) => a + b, 0)
  return [
    3.4 + r() * 1.9,
    0.9 + r() * 1.1,
    splits.map((n) => [n / sum, (r() - 0.5) * 0.75, r() * 0.55, 0.82 + r() * 0.43]),
    1.15 + r() * 0.62,
    1.29,
    (r() - 0.5) * 0.68,
  ]
}
export function cascade(s) {
  let [height, width, stages, spray, depth, yaw] = falls[s.id] || illustration(s),
    { r, put } = s
  let z = -depth * 0.65 - stages.reduce((v, a) => v + a[2], 0) * 0.61,
    y = height,
    x = stages[0][1],
    w = width * stages[0][3]
  const levels = []
  for (let [fraction, nx, dz, m] of stages) {
    levels.push({ x, y, z, w, nx, ny: max(0, y - height * fraction), nz: z + dz + 0.38, nw: m * width })
    x = nx
    y -= height * fraction
    z += dz + 0.38
    w = m * width
  }
  const h0 = levels[0],
    foot = z
  s.cascade = height
  const waterClock = currents(s),
    plant = grove(s)
  // Weathered strata in world space keep their grain aligned over adjoining ledges.
  const rock = s.mat('white', 'stone')
  rock.customProgramCacheKey = () => 'rain-rock'
  rock.onBeforeCompile = (sh) => {
    sh.vertexShader =
      'varying vec3 wall;\n' +
      sh.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      wall=(instanceMatrix*vec4(position,1.)).xyz;`,
      )
    sh.fragmentShader =
      'varying vec3 wall;\n' +
      sh.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 q=vec2(wall.x+.67*wall.z,wall.y-.162*wall.x+.009*wall.z);
      float seam=texture2D(map,q*vec2(.55,2.8)).g;
      float f=texture2D(map,q*.27).r*.54+texture2D(map,vec2(q.x*.076,q.y*.33)).r*.46;
      float v=texture2D(map,q*5.6).r;
      float moss=smoothstep(.82,.95,f*.66+v*.34);
      vec3 hue=mix(diffuseColor.rgb,vec3(.084,.137,.031),moss*.89);
      float cut=smoothstep(.54,.83,.59*seam+.41*v);
      diffuseColor.rgb=hue*clamp(.92+(f-.784)*2.5+(seam-.8)*1.2+(v-.82)*1.33,.31,1.76)*(.39+.61*cut);`,
      )
  }
  const river = grid(
    36,
    66,
    (u, v) => {
      let x = h0.x + (u - 0.5) * h0.w + sin(v * 5.9) * 0.32
      return [x, height + 0.055, h0.z - 0.1 - 6.58 * v]
    },
    (x, y, z) => lerp('#448686', '#c0dace', fb(x * 2, z)),
    6,
  )
  const stream = add(s.scene, river, s.mat('white', 'ground'))
  const uv = river.attributes.uv,
    original = uv.array.slice()
  s.animate.push((t, q) => {
    for (let i = 0; i < uv.count; i++) uv.setY(i, original[2 * i + 1] + waterClock.now.value * 0.57)
    uv.needsUpdate = true
  })

  const bank = (x, z) => {
    const a = 2.47 + 0.2 * width + sin(z * 1.8) * 0.24 + noise(x, z) * 0.68
    return (
      min(0.55 + 1.92 * smooth((-z + foot + 3) * 0.19) + noise(x, z) * 0.72, (abs(x) - a) * 1.61) +
      noise(x * 2, z * 2) * 0.39
    )
  }
  s.surface(
    29,
    115,
    bank,
    (x, y, z) => lerp('#484136', '#50702f', clamp(0.19 + y * 0.31 + fb(x, z) * 0.52)),
    19,
  )
  // Rock steps continue behind each sheet. Vertical walls meet the raised upstream plateau.
  for (let j = 0; j < levels.length; j++) {
    let l = levels[j],
      last = levels[j - 1]
    escarpment(s, l, j)
    const back = last ? last.z - 0.23 : -7
    put(
      'box',
      '#262420',
      [0, (l.y - 0.8) / 2, (l.z + back) / 2 - 0.16],
      [15, l.y + 0.72, l.z - back],
      undefined,
      'stone',
    )
    for (let i = 0; i < (s.eco ? 105 : 169); i++) {
      let a = (r() - 0.5) * 15,
        yy = mix(l.ny - 0.23, l.y - 0.32, r()),
        k = 0.22 + r() * 0.89
      let edge = abs(a - l.x) - max(l.nw, l.w) * 0.58 - abs(l.x - l.nx)
      if (edge < k * 1.7 + 0.08) {
        k = min(k, max(0.096, edge * 0.47))
        if (edge < 0.16) continue
      }
      let b = l.z + (edge < 0.13 ? -k - 0.14 : noise(a * 2, yy) * 0.82 - 0.46)
      put(
        'boulder',
        lerp('#242923', '#716555', r() * 0.9),
        [a, yy, b],
        [k * 1.67, k * 0.61, k * 0.91],
        [r() * 0.42, r(), r() * 0.24],
        'stone',
      )
      if (edge > 0.34 && r() > 0.77)
        plant(a, yy + k * 0.38, b + k * 0.51, k * 0.89, true, lerp('#195124', '#749d42', r()))
    }
    // Ferns and hanging vines frame the opening rather than crossing the flow.
    for (let side of [-1, 1])
      for (let j = 0; j < (s.eco ? 21 : 37); j++) {
        const ax = l.x + side * (max(l.w, l.nw) * 0.67 + 0.14 + r() * 4.8)
        const top = l.y + 0.04 - r() * (l.y - l.ny) * 0.95
        const az = l.z + 0.32 + r() * 0.38
        const n = 3 + Math.floor(r() * 12)
        for (let k = 0; k < n; k++) {
          const sign = k % 2 ? 1 : -1
          const c = lerp('#0d3a1e', '#98ba41', 0.16 + r() * 0.8)
          put(
            'leaf',
            c,
            [ax + 0.041 * sign + 0.08 * sin(0.4 * k + j), top - 0.053 * k, az + 0.05 * sin(j + k * 0.25)],
            [0.024 + r() * 0.012, 0.009, 0.044 + r() * 0.042],
            [0.45, sign * 0.94, 0.19],
            'stem',
          )
        }
      }
    pour(s, l, j, j === levels.length - 1, spray, waterClock)
  }
  const pool = water(s, 0, '#12655c', 29, 0.017)
  const mat = pool.material
  mat.uniforms.splash = { value: new T.Vector2(x, foot) }
  mat.fragmentShader =
    'uniform vec2 splash;\n' +
    mat.fragmentShader
      .replace(
        'float k=grain',
        `
    float radial=length((p-splash)*vec2(.74,1.));
    float s1=grain(p*vec2(.27,1.34)+vec2(.078*time,-.11*time));
    float ink=grain(p*vec2(.69,3.65)-vec2(.103*time,.17*time));
    float k=grain`,
      )
      .replace(
        'float fr=pow',
        `
    n.xz+=(vec2(s1,ink)-.8)*.57;
    n.z+=.154*sin(radial*23.-time*5.4+s1*4.)*exp(-radial*.52);
    n=normalize(n);
    reflectSky=reflect(-v,n);
    float fr=pow`,
      )
      .replace(
        'a=mix(a,horizon,fr*.68+.08);',
        `
    float sunlit=smoothstep(.44,3.82,wp.z-splash.y+sin(p.x)*.72)*smoothstep(.31,.85,s1);
    a*=.38+sunlit*.93;
    a=mix(a,horizon,fr*(.12+.21*sunlit));
    a+=vec3(.17,.32,.27)*day*exp(-radial*radial*.62)*(.65+s1*.58);`,
      )
      .replace('*.46+pow(spot,180.)*.8', '*.051+pow(spot,180.)*.23')

  for (let k = 0; k < 5; k++) ripple(s, x + (r() - 0.5) * w, 0.03, foot + 0.34, 1.1 + r() * 0.99, k / 5)
  for (let i = 0; i < (s.eco ? 71 : 124); i++) {
    let xx = (r() - 0.5) * 18,
      zz = r() * 13 - 6
    if (zz < h0.z && abs(xx - h0.x) > 0.71 * h0.w + 1.32)
      plant(xx, height - 0.12, zz, 1.3 + r() * 2.62, false, lerp('#224c28', '#719542', r()))
    else if (bank(xx, zz) > 0.14 && abs(xx) > 3.1) {
      let k = r() * 0.64 + 0.22
      put(
        'rock',
        lerp('#313332', '#76715a', r()),
        [xx, bank(xx, zz), zz],
        [k, k, k * 1.16],
        [r(), r(), 0],
        'stone',
      )
      if (zz < 2.2 || abs(xx) > 4) plant(xx, bank(xx, zz), zz, r() * 1.32 + 0.52, r() > 0.5)
    }
  }
  for (let i = 0; i < (s.eco ? 145 : 520); i++) {
    const a = (r() - 0.5) * 12.2
    const l = levels[Math.floor(r() * levels.length)]
    if (abs(a - l.x) < max(l.w, l.nw) * 0.66 + 0.5) continue
    const yy = l.y - 0.12,
      zz = l.z - 0.12 - r() * 0.45
    for (let j = 0; j < 6; j++)
      put(
        'leaf',
        lerp('#204121', '#7d9f3f', r()),
        [a + r() * 0.18, yy + r() * 0.38, zz],
        [0.032, 0.26, 0.06],
        [r() * 2 - 1, r(), r() * 2 - 1],
      )
  }
  // Forested ridges rise beyond the upper river and remain visible over the lip.
  for (let k = 0; k < 2; k++) {
    const ridge = grid(
      84,
      14,
      (u, v) => {
        const x = (u - 0.5) * 38
        const h = height + 1.1 + k * 1.4 + 1.31 * sin(x * 0.41 + k * 2.9) + 1.4 * fb(x * 0.95, 33 + k)
        return [x, (h + 3) * v - 3, -7.27 - 4.91 * k - 1.36 * v + noise(x * 0.52, 1.7) * 0.75]
      },
      (x, y, z) => lerp(k ? '#354f46' : '#1c472d', k ? '#749178' : '#789843', fb(x * 0.97, y * 1.1)),
      12,
    )
    add(s.scene, ridge, s.mat('white', 'ground'))
  }
  for (let k = 0; k < 14; k++) {
    let a = (k - 6.5) * 1.13
    plant(a, height - 0.12, -6.77 + 0.2 * r(), 0.85 + r() * 1.36, true, lerp('#235331', '#739448', r()))
  }
  distanceHills(s, 4.7)
  s.scene.fog.density = 0.025
  s.frames = [
    [0, height * 0.43, foot - 0.48, max(8.56, height * 1.98), yaw, 0.18],
    [h0.x, height - 0.48, h0.z, 4.35, yaw + 0.34, 0.1],
    [x, 0.68, z, 4.8, yaw - 0.21, 0.155],
  ]
  s.marks = [
    [h0.x, height, h0.z],
    [x, 0.23, z],
  ]
}

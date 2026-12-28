import {
  T,
  grid,
  add,
  noise,
  fb,
  mix,
  clamp,
  smooth,
  lerp,
  cos,
  sin,
  PI,
  TAU,
  sqrt,
  abs,
  max,
  min,
  pow,
  exp,
  particles,
  random,
} from './studio.js'

// Accumulate distance instead of multiplying an absolute time by the slider.
// A flow change cannot teleport droplets or rewind the mist.
export function currents(s) {
  const now = { value: 0 },
    rate = { value: 1 }
  let last
  s.animate.push((t, state) => {
    const dt = last === undefined || t < last ? 0 : min(0.2, t - last)
    if (last === undefined || t < last) now.value = t
    last = t
    rate.value += ((state.flow ?? 1) - rate.value) * (1 - exp(-5 * dt))
    now.value += dt * (0.46 + 0.54 * rate.value)
  })
  return { ...s.uniforms, now, rate }
}

const noiseGL = `
uniform sampler2D tex;
uniform float now,rate,day;
varying vec2 uvFlow;
float n(vec2 p){ return clamp((texture2D(tex,p).r-.603)*2.4,0.,1.); }
`
const riverVert = `
uniform float now;
uniform float layer;
varying vec2 uvFlow;
void main(){
 uvFlow=vec2(uv.x,1.-uv.y);
 vec3 p=position;
 float t=uvFlow.y;
 p.x+=(.004+.023*t)*sin(37.*uv.x+12.*t-now*5.2+layer);
 p.z+=(.009+.023*t)*cos(63.*uv.x+22.*t-now*8.1);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const riverFrag =
  noiseGL +
  `
uniform float layer, clockRate, seed;
void main(){
 vec2 v=uvFlow;
 float t=v.y;
 float ts=now*clockRate;
 float s=v.x+.012*sin(t*7.+seed)+.006*sin(33.*v.x+13.*t-ts*9.);
 float u=s+(n(vec2(s*3.2,t*.38-ts*.36))-.5)*.024;
 float f=n(vec2(u*1.57+seed,t*.5-ts*.31));
 float vein=n(vec2(u*5.3+layer*.77,t*.48-ts*.49));
 float spray=n(vec2(u*14.2,t*.49-ts*.52));
 float grain=n(vec2(s*32.+seed,t*1.65-ts*1.65));
 float streak = f*.24+vein*.36+spray*.26+grain*.14;
 float core=sin(3.14159*clamp(v.x,0.,1.));
 float outline=core*(.84+rate*.16)-max(0.,1.-rate)*.73;
 float strands=n(vec2(s*2.27+seed,.12*t));
 float lace=smoothstep(.08,.72,.52*strands+.48*n(vec2(u*1.22,.03*t))-.08);
 float mask = smoothstep(-.08,.29,outline + .25*(spray-.67)+.18*(vein-.8)-t*.08);
 mask*=smoothstep(.055,.32,strands*.65+streak*.53+(rate-.72)*.16);
 float white=smoothstep(.29,.91,streak+core*.035+t*.098-.095*(1.-smoothstep(.08,.3,t)));
 vec3 c=mix(vec3(.024,.128,.126),vec3(.52,.81,.88),white);
 c=mix(c,vec3(.98,1.,1.),smoothstep(.59,.97,streak+t*.145));
 float breakup=smoothstep(.09,.63,streak*1.1);
 float base=mask*(.61+.32*breakup)*mix(.97,.63,t)*(.64+.36*lace);
 float air=mask*(.064+.5*smoothstep(.32,.81,streak))*lace*(.6+.4*t);
 gl_FragColor = vec4(c*(.09+.91*day),mix(base,air,layer));
 #include <colorspace_fragment>
}`

function foam(s, l, water, last, k) {
  const width = last ? l.nw * 1.79 + 0.36 : l.nw * 1.45,
    depth = last ? 1.84 : 0.48
  const g = grid(18, 17, (u, v) => [
    l.nx + (u - 0.5) * width,
    l.ny + (last ? 0.041 : 0.037) + 0.044 * (1 - v) * sin(u * 31 + v * 8),
    l.nz - (last ? 0.31 : 0.39) + v * depth + 0.093 * sin(u * 33) + 0.035 * cos(51 * u),
  ])
  const m = new T.ShaderMaterial({
    uniforms: water,
    depthWrite: false,
    transparent: true,
    side: T.DoubleSide,
    vertexShader: `
    varying vec2 uvFlow;
    void main(){ uvFlow=vec2(uv.x,1.-uv.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:
      noiseGL +
      `
    void main(){
      vec2 v=uvFlow-vec2(.5,.22);
      float rr=length(v*vec2(1.96,1.24));
      float f=n(vec2(v.x*1.74,v.y*.9-now*.226));
      float bubbles=n(v*vec2(3.7,3.8)+vec2(.12*f,-now*.45));
      float froth=1.-smoothstep(.1,1.,rr+(.58-f)*.24);
      float ripple=.58+.42*cos(51.*rr-now*8.+f*4.8);
      float a=smoothstep(.37,.89,bubbles*.58+froth*.74+.09*ripple)*smoothstep(.0,.11,uvFlow.y);
      a*=1.-smoothstep(.67,.96,rr);
      gl_FragColor=vec4(mix(vec3(.28,.61,.58),vec3(.96,1.,1.),froth*.71+.29*f)*(.09+.91*day),a*(.67+.18*rate));
      #include <colorspace_fragment>
    }`,
  })
  if (!last) m.fragmentShader = m.fragmentShader.replace('a*(.67+.18*rate)', 'a*(.17+.07*rate)')
  const patch = add(s.scene, g, m)
  patch.renderOrder = 5
}

export function pour(s, l, index, last, spray, water) {
  const delta = l.y - l.ny,
    r = random(s.id + '-fall' + index),
    height = max(0.14, delta)
  const speed = 1.21 / sqrt(height + 0.56)
  const drop = (u, v, layer = 0) => {
    const f = max(0, (v - 0.12) / 0.88),
      a = 0.075 * f + 0.925 * f * f
    const turbulence =
      0.027 * sin(u * 22 + f * 11 + index) +
      0.024 * sin(u * 51 + 4 * f) +
      0.046 * sin(u * 11 + 4 * f * index) * f
    const spread = 1 - 0.194 * sin(PI * f) + 0.26 * a + 0.08 * layer
    const width = mix(l.w, l.nw, smooth(a)) * spread
    const bulge = 0.089 * sin(PI * f) * min(2, height)
    return [
      mix(l.x, l.nx, a) + (u - 0.5) * width + turbulence * (0.33 + f),
      l.y + 0.035 - delta * a + 0.021 * cos(u * 29 + v * 0.52) + 0.012 * sin(u * 16 + v * 1.2),
      l.z +
        (v < 0.12 ? (v - 0.12) * 6.5 : f * (l.nz - l.z)) +
        bulge +
        0.115 * layer +
        (0.061 + 0.096 * a) * sin(u * 18 + index) +
        turbulence * 1.2,
    ]
  }
  for (let layer = 0; layer < 2; layer++) {
    const g = grid(s.eco ? 31 : 57, s.eco ? 25 : 46, (u, v) => drop(u, v, layer))
    const m = new T.ShaderMaterial({
      uniforms: { ...water, clockRate: { value: speed }, layer: { value: layer }, seed: { value: r() } },
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      vertexShader: riverVert,
      fragmentShader: riverFrag,
    })
    const o = add(s.scene, g, m)
    o.renderOrder = 3 + layer
  }
  // Thin strands leave the uneven rock lip on their own ballistic arcs.
  if (!last) {
    for (let j = 0; j < 12; j++) {
      const q = r() - 0.5,
        d = 0.044 + 0.15 * r()
      const at = l.nx + l.nw * q
      s.put(
        'boulder',
        lerp('#203127', '#554f42', r()),
        [at, l.ny - 0.056 + d * 0.18, l.nz - 0.008 - 0.11 * r()],
        [d, d * 0.89, d * 1.27],
        [0.13, r(), r() * 0.26],
        'stone',
      )
    }
  }
  const streaks = Array.from({ length: s.eco ? 8 : 17 }, () => [r(), r(), r()])
  const positions = [],
    indices = []
  for (const [a, b, c] of streaks) {
    const offset = positions.length / 3
    for (let j = 0; j <= 23; j++) {
      const f = j / 23,
        start = offset + j * 2
      for (const d of [-1, 1]) positions.push(...drop(clamp(a + d * (0.002 + 0.01 * b)), f, 0.4 + 0.58 * c))
      if (j) indices.push(start - 2, start - 1, start, start - 1, start + 1, start)
    }
  }
  const threads = new T.BufferGeometry()
  threads.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  threads.setIndex(indices)
  const material = new T.MeshBasicMaterial({
    color: 0xe9ffff,
    transparent: true,
    depthWrite: false,
    opacity: 0.11,
    side: T.DoubleSide,
  })
  const strip = add(s.scene, threads, material)
  strip.renderOrder = 4
  s.animate.push(() => {
    material.opacity =
      water.day.value * (0.103 + 0.057 * sin(water.now.value * 3.2)) * smooth((water.rate.value - 0.44) * 2.1)
  })
  const trail = Array.from({ length: s.eco ? 105 : 285 }, () => [r(), r(), r()])
  const droplets = particles(
    s,
    trail.length,
    '#eeffff',
    0.024,
    (i) => {
      const [u, offset, a] = trail[i],
        v = (offset + water.now.value * speed * (0.93 + 0.18 * a)) % 1
      return drop(0.5 + (u - 0.5) * min(1, 0.41 + 0.64 * water.rate.value), v, 0.63 + a * v * 2.4)
    },
    0.61,
  )
  droplets.renderOrder = 6
  foam(s, l, water, last, index)
  const seeds = Array.from({ length: s.eco ? 71 : 201 }, () => [r() - 0.5, r(), r() * TAU, r()])
  const mist = particles(
    s,
    seeds.length,
    '#ddf8fa',
    0.148 * spray,
    (i) => {
      const [x, o, angle, a] = seeds[i],
        v = (o + water.now.value * (0.63 + 0.61 * a)) % 1
      return [
        l.nx + x * l.nw + v * cos(angle) * 0.73,
        l.ny + (0.19 + 0.28 * a) * spray * 4 * v * (1 - v) * water.rate.value,
        l.nz + v * (0.59 + 0.44 * sin(angle)),
      ]
    },
    0.112,
  )
  mist.renderOrder = 7
  const fizz = particles(
    s,
    Math.floor(seeds.length * 0.79),
    '#f1ffff',
    0.037,
    (i) => {
      const [x, f, theta, a] = seeds[i],
        t = (water.now.value * 1.64 + f) % 1
      return [
        l.nx + x * l.nw * 0.93 + t * cos(theta) * 0.47,
        l.ny + 0.065 + t * (1 - t) * 1.84 * a * water.rate.value,
        l.nz + t * (0.52 + 0.32 * sin(theta)),
      ]
    },
    0.71,
  )
  fizz.renderOrder = 6
  s.animate.push(() => {
    const q = water.day.value
    mist.material.opacity = 0.179 * q * water.rate.value
    fizz.material.opacity = 0.47 * q
    droplets.material.opacity = 0.6 * q
  })
}

export function escarpment(s, l, index) {
  const depth = (x, y) => {
    const gap = abs(x - l.x) - l.w * 0.5
    return (
      l.z -
      0.24 +
      0.105 * noise(x * 4, y * 2) +
      smooth(gap * 2) * (0.39 * fb(x * 1.6, y * 5.1) + 0.06 * sin(y * 22 - x * 1.38))
    )
  }
  const g = grid(
    s.eco ? 76 : 162,
    s.eco ? 32 : 70,
    (u, v) => {
      const x = (u - 0.5) * 14.6,
        y = mix(l.ny - 0.39, l.y + 0.06, v)
      return [x, y, depth(x, y)]
    },
    (x, y, z) => {
      const band = fb(x * 2.88, y * 11.6 - x * 0.72),
        moss = fb(x * 2.56, y * 2.11)
      return lerp(lerp('#1b241e', '#715d4b', smooth(1.8 * band - 0.37)), '#66812d', smooth((moss - 0.53) * 4.2))
    },
    12,
  )
  add(s.scene, g, s.mat('white', 'ground'))
  const r = random('ferns' + index + s.id)
  for (let n = 0; n < (s.eco ? 18 : 46); n++) {
    let x = l.x + (r() < 0.5 ? -1 : 1) * (l.w * 0.61 + 0.19 + r() * 3.2)
    const y = mix(l.ny, l.y, r()),
      z = depth(x, y) + 0.47
    const scale = 0.13 + r() * 0.43
    for (let j = 0; j < 7; j++) {
      const t = (TAU * j) / 7,
        a = cos(t),
        b = sin(t)
      for (let i = 1; i <= 6; i++) {
        const u = i / 6
        s.put(
          'leaf',
          lerp('#1c5227', '#9cbc48', u * 0.8),
          [x + a * u * scale, y + scale * (0.64 * sin(PI * u) - 0.16 * u), z + b * u * scale],
          [scale * 0.056, scale * 0.017, scale * (0.24 - 0.14 * u)],
          [0.86 * cos(u * PI), PI / 2 - t, 0.08],
          'stem',
        )
      }
    }
  }
}

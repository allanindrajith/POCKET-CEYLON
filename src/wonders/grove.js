// One alpha-tested atlas of twigs and leaflets, reused over a crown of bent meshes.
import { T, PI, TAU, vec, grid, add, lerp, col, cos, sin, random, fb, noise, smooth } from './studio.js'

function foliageMap() {
  const c = document.createElement('canvas')
  c.width = c.height = 384
  const g = c.getContext('2d'),
    r = random(206)
  function leaf(x, y, pos, l) {
    g.save()
    g.translate(x, y)
    g.rotate(pos)
    const w = l * (0.24 + r() * 0.12),
      b = 108 + r() * 127
    g.fillStyle = 'rgb(' + b + ',' + Math.min(255, b + 9) + ',' + b * 0.78 + ')'
    g.beginPath()
    g.moveTo(0, 0)
    g.quadraticCurveTo(-w, -l * 0.36, 2, -l)
    g.quadraticCurveTo(w * 1.28, -l * 0.38, 0, 0)
    g.fill()
    g.restore()
  }
  function twig(x, y, a, len, level) {
    const n = level ? 6 : 8
    g.lineWidth = level ? 2.9 : 1.43
    g.strokeStyle = level ? '#695333' : '#967555'
    for (let i = 0; i < n; i++) {
      const xx = x + (sin(a) * len) / n,
        yy = y - (cos(a) * len) / n
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(xx, yy)
      g.stroke()
      x = xx
      y = yy
      a += (r() - 0.5) * 0.22
      if (level && i < 5) twig(x, y, a + (i % 2 ? 1 : -1) * (0.4 + 0.52 * r()), len * (0.59 - 0.064 * i), 0)
      for (const d of [-1, 1]) leaf(x, y, a + d * (0.42 + 0.92 * r()), 16 + 22 * r())
    }
    leaf(x, y, a, 25)
  }
  for (let i = 0; i < 9; i++) twig(192, 222, (i - 4) * 0.69, 100 + r() * 52, 1)
  const m = new T.CanvasTexture(c)
  m.colorSpace = T.SRGBColorSpace
  m.anisotropy = 4
  return m
}
export function grove(s) {
  if (s.grove) return s.grove
  const r = random('canopy-' + s.id)
  const g = grid(3, 2, (u, v) => [u - 0.5, 0.5 - v, 0.177 * sin(PI * u) - 0.29 * (v - 0.5) ** 2])
  const mat = new T.MeshLambertMaterial({
    color: 0xffffff,
    side: T.DoubleSide,
    alphaTest: 0.345,
    map: foliageMap(),
  })
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.windTime = s.uniforms.time
    sh.vertexShader =
      'uniform float windTime;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    vec3 pivot=instanceMatrix[3].xyz;
    float breeze=sin(.86*windTime+dot(pivot,vec3(1.4,.9,.47))+position.y);
    transformed.x+=breeze*.021*(.44+position.y);
    vec3 eye=(viewMatrix*vec4(pivot,1.)).xyz;
    transformed*=smoothstep(.86,2.16,length(eye));`,
      )
  }
  const instances = [],
    dummy = new T.Object3D()
  s.grove = (x, y, z, h, bush = false, tone = '#648d45') => {
    const size = h * (bush ? 0.69 : 0.53),
      top = h * (bush ? 0.4 : 0.766),
      a = r() * 6.28,
      lean = sin(a) * h * 0.079
    const base = [x, y - 0.06, z],
      fork = [x + lean, y + h * 0.386, z + lean * 0.39]
    if (!bush) {
      s.line(base, fork, h * 0.041, '#604d39', false, 'stem')
      s.line(fork, [x, y + h * 0.762, z], h * 0.029, '#473b29', false, 'stem')
    }
    const groups = bush ? 3 : s.eco ? 5 : 8
    for (let k = 0; k < groups; k++) {
      const theta = a + 2.4 * k,
        spread = size * (0.28 + 0.62 * r()) * (k === 0 ? 0 : 1)
      const p = [
        x + spread * sin(theta),
        y + top + h * (k === 0 ? 0.16 : r() * 0.28 - 0.18),
        z + spread * cos(theta),
      ]
      const mid = [x + lean * 0.65 + (p[0] - x) * 0.52, p[1] - h * 0.157, z + (p[2] - z) * 0.48]
      if (!bush) {
        s.line(fork, mid, h * 0.017, '#493c29', false, 'stem')
        s.line(mid, p, h * 0.009, '#584630', false, 'stem')
      }
      const scale = size * (0.65 + r() * 0.465)
      const n = s.eco ? 3 : 5
      for (let j = 0; j < n; j++) {
        const f = (TAU * j) / n,
          rad = j ? scale * 0.229 : 0
        dummy.position.set(p[0] + rad * sin(f), p[1] + (r() - 0.44) * rad, p[2] + rad * cos(f))
        dummy.rotation.set(-0.64 + r() * 0.96, f + a, r() * 1.28 - 0.64, 'YXZ')
        dummy.scale.set(scale * 1.27, scale * (0.79 + r() * 0.41), scale)
        dummy.updateMatrix()
        const c = col(tone).multiplyScalar((bush ? 0.85 : 1.2) * (0.59 + 0.92 * r()))
        instances.push([dummy.matrix.clone(), c])
      }
    }
  }
  const finish = s.finish
  s.finish = () => {
    finish()
    const mesh = new T.InstancedMesh(g, mat, instances.length)
    for (let i = 0; i < instances.length; i++) {
      mesh.setMatrixAt(i, instances[i][0])
      mesh.setColorAt(i, instances[i][1])
    }
    instances.length = 0
    mesh.castShadow = !s.eco
    mesh.receiveShadow = true
    mesh.computeBoundingSphere()
    s.scene.add(mesh)
  }
  return s.grove
}

export function woodland(s, waterhole, h) {
  const r = random('understorey'),
    plant = grove(s)
  for (let i = 0; i < (s.eco ? 54 : 94); i++) {
    const a = r() * TAU,
      d = 6.1 + 12 * r(),
      x = d * cos(a),
      z = d * sin(a)
    if ((z > 1.2 && d < 10.2) || h(x, z) < -0.1 || (waterhole && x < -0.4 && z < 0 && x > -2.95)) continue
    plant(x, h(x, z), z, 1.9 + 4 * r(), false, lerp('#194733', '#77953e', 0.2 + 0.74 * r()))
  }
  for (let i = 0; i < (s.eco ? 55 : 114); i++) {
    const a = r() * TAU,
      d = 3.62 + 7.41 * r(),
      x = d * cos(a),
      z = d * sin(a)
    if (h(x, z) < -0.06 || (z > 1.52 && d < 5.95)) continue
    plant(x, h(x, z), z, 0.49 + r() * 1.41, true, lerp('#25462b', '#7f9639', r()))
  }
  // A fine curved grass shape, litter and riparian stones add contact at hoof level.
  s.shapes.reed = grid(1, 4, (u, v) => [(u - 0.5) * (0.061 * v + 0.002), 1 - v, 0.32 * (1 - v) ** 2])
  for (let j = 0; j < (s.eco ? 670 : 1650); j++) {
    const x = r() * 16 - 8,
      z = 13 * r() - 8,
      y = h(x, z),
      d = Math.hypot(x, z)
    if (y < -0.064) continue
    if (d < 3.1) {
      const k = 0.022 + 0.071 * r()
      if (j % 2 === 0)
        s.put(
          'leaf',
          lerp('#57422d', '#b7a555', r()),
          [x, y + 0.008, z],
          [k * 0.41, 0.008, k],
          [0, r() * 6, 0.12],
        )
      continue
    }
    const k = (0.083 + 0.38 * r()) * (0.47 + noise(x, z))
    for (let i = 0; i < 6; i++)
      s.put(
        'reed',
        lerp('#355729', '#beae63', r()),
        [x + r() * 0.18, y - 0.036, z + r() * 0.16],
        [k, k * (0.64 + 0.61 * r()), k],
        [(r() - 0.5) * 0.52, r() * TAU, 0.5 * r() - 0.25],
        'stem',
      )
  }
  if (waterhole)
    for (let j = 0; j < 83; j++) {
      const z = r() * 11 - 6,
        x = -1.62 - r() * 0.56,
        y = h(x, z)
      if (Math.abs(z + 0.27) < 0.9) continue
      const d = 0.028 + 0.125 * r()
      s.put(
        'boulder',
        lerp('#403827', '#846d54', r()),
        [x, Math.max(y, -0.12), z],
        [d, 0.065, d * 0.73],
        [0.06, r() * 6, 0.03],
        'stone',
      )
    }
  // A softer pool of skylight and a cool rim separate the hide from the tree line.
  const edge = new T.DirectionalLight(0xc9e8ff, 0.88)
  edge.position.set(1.7, 3, -5)
  s.scene.add(edge)
  s.animate.push(() => {
    edge.intensity = 0.92 * s.uniforms.day.value
    s.hemi.intensity *= 0.945
    s.sun.intensity *= 1.16
  })
}

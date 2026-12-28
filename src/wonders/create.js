import { behaviourTrack } from './behaviour.js'
import { land, landIds } from './land.js'
import { animal, species } from './animals.js'
import { studio, T, vec, sin, cos, smooth, max } from './studio.js'
import { peak, cascade } from './highlands.js'
export function create(id, eco = false) {
  let s = studio(id, eco)
  try {
    if (species.includes(id)) {
      const weights = behaviourTrack(id)
      s.motion = weights(0, {})
      s.animate.push((time, q) => weights(time, q))
    }
    if (id === 'sri-pada') peak(s)
    else if (species.includes(id)) animal(s)
    else if (landIds.includes(id)) land(s)
    else cascade(s)
    s.finish()
    return s
  } catch (e) {
    s.free()
    throw e
  }
}
export function aim(camera, frame, aspect, world) {
  let [x, y, z, d, a, b] = frame
  if (world?.cascade) {
    // Arc over the upstream shelf when the visitor orbits behind the cliff.
    const k = smooth((0.88 - cos(a)) / 0.94)
    b += k * max(0, 1.09 - b)
    y += k * max(0, world.cascade * 0.86 - y)
    d += k * max(0, world.cascade * 1.54 - d)
  } else if (world && landIds.includes(world.id)) {
    let gain = smooth((0.95 - cos(a - world.frames[0][4])) / 0.9)
    b += gain * max(0, 0.669 - b)
  }
  const aperture = world && species.includes(world.id) ? 1.59 : 1.24
  const r = d * Math.max(1, aperture / aspect)
  if (
    world?.scene?.fog &&
    species.includes(world.id) &&
    !['turtle', 'dolphin', 'blue-whale'].includes(world.id)
  )
    world.scene.fog.density = 0.028 * Math.min(1, aspect / 1.5)
  camera.aspect = aspect
  camera.position.set(x + r * sin(a) * cos(b), y + r * sin(b), z + r * cos(a) * cos(b))
  camera.lookAt(x, y, z)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
export function renderer(canvas, eco = false, live = false) {
  const gl = new T.WebGLRenderer({
    canvas,
    antialias: !eco && (!live || !matchMedia('(pointer:coarse)').matches),
    powerPreference: eco ? 'low-power' : 'high-performance',
    preserveDrawingBuffer: false,
  })
  gl.shadowMap.enabled = !eco
  gl.shadowMap.type = T.PCFSoftShadowMap
  return gl
}
export function camera() {
  return new T.PerspectiveCamera(39, 1, 0.048, 260)
}
export function defaultSky(id) {
  return id === 'sri-pada' ? 0.527 : 0.915
}

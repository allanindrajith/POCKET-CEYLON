import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { places, indexed, guide, clean, filterPlaces, asText, swap, art } from '../src/places.js'
import { home, interpolate, shift, angleDelta } from '../src/world/camera.js'
import { viewOf, decode, grade, raster } from '../src/world/render.js'
import { life } from '../src/world/life.js'
import { track } from '../src/world/math.js'
import { land } from '../scripts/island.js'

const near = (a, b) => assert.ok(Math.abs(a - b) < 0.00001, a + ' ≠ ' + b)
test('Every classic tour stop is unique and linked to packaged artwork', () => {
  assert.equal(places.length, 9)
  assert.deepEqual([...guide].sort(), places.map((p) => p.id).sort())
  for (const key of [...places.map((p) => p.photo), 'reef', 'ocean']) {
    const photo = readFileSync('public' + art(key))
    assert.equal(photo.toString('ascii', 8, 12), 'WEBP')
    assert.ok(photo.length > 4500)
  }
})
test('The destination filter matches landmarks and regions and intersects with categories', () => {
  assert.deepEqual(filterPlaces('  BrIdGe ', 'All'), [indexed.ella])
  assert.deepEqual(filterPlaces('bridge', 'City'), [])
  assert.equal(filterPlaces('central', 'Heritage').length, 3)
  assert.deepEqual(filterPlaces('', 'Wildlife'), [indexed.yala])
  assert.equal(filterPlaces('', 'All').length, 9)
})
test('Trip recovery drops invalid, unknown and duplicate IDs', () => {
  assert.deepEqual(clean(['galle', 'ella', 'galle', 'toString', '__proto__', 'invalid', 0, null]), [
    'galle',
    'ella',
  ])
  assert.deepEqual(clean('jaffna'), [])
})
test('Reordering maintains a stable tour and its downloaded itinerary', () => {
  const trip = ['galle', 'ella', 'kandy']
  const next = swap(trip, 1, -1)
  assert.deepEqual(next, ['ella', 'galle', 'kandy'])
  assert.equal(trip[0], 'galle')
  assert.deepEqual(swap(next, 0, -1), next)
  assert.deepEqual(swap(next, 2, 1), next)
  assert.match(asText(next), /1\. Ella — Nine Arch Bridge[\s\S]+2\. Galle[\s\S]+3\. Kandy/)
})
const sizes = [
  [320, 640],
  [390, 844],
  [784, 393],
  [820, 1150],
  [1024, 768],
  [1280, 720],
  [1363, 936],
  [1536, 864],
  [1920, 1080],
]
test('The initial classic camera keeps all nine markers on screen', () => {
  for (const [w, h] of sizes) {
    const V = viewOf(home(w, h))
    for (const place of places) {
      const [x, y] = V.at(...place.label)
      const guard = w < 790 && h > w ? 125 : h < 616 ? 40 : w < 790 ? 61 : 82
      assert.ok(
        x > 0 && x < w && y >= guard && y < h - 16,
        place.name + ' at ' + w + 'x' + h + ' has coordinates ' + [x, y],
      )
    }
  }
})
test('Each destination lands on its own focal point while changing orientation', () => {
  for (const [w, h] of sizes) {
    const from = home(w, h)
    for (const p of places) {
      const to = home(w, h, p)
      for (const f of [0, 0.25, 0.5, 0.75, 1]) {
        const transition = interpolate(from, to, f)
        assert.ok(Object.values(transition).every(Number.isFinite))
        assert.ok(transition.k > 0)
      }
      const [x, y] = viewOf(interpolate(from, to, 1)).at(...p.position)
      near(x, to.cx)
      near(y, to.cy)
      assert.ok(x > 0 && x < w && y > 0 && y < h)
    }
  }
  near(angleDelta(0.1, 2 * Math.PI - 0.1), 0.2)
})
test('Panning follows the pointer after rotation and tilt', () => {
  const cam = home(1363, 936, indexed.galle)
  const p = indexed.ella.position
  const before = viewOf(cam).at(...p)
  shift(cam, 39, -32)
  const after = viewOf(cam).at(...p)
  near(after[0] - before[0], 39)
  near(after[1] - before[1], -32)
})
test('The track clears the terrain over the central valley', () => {
  for (let i = -7; i <= 7; i++) {
    const [x, y, z] = track(i * 0.2)
    assert.ok(z - land(x, y).h > 0.66)
  }
})
test('The train, boats, balloons and birds update their 3D meshes in place', () => {
  const animate = life(),
    first = animate(0)
  assert.equal(first.length, 10)
  const copy = first.map((m) => m.pos.slice(0, m.size))
  const later = animate(2.3)
  later.forEach((m, i) => {
    assert.ok(m.size > 9 && m.size % 9 === 0 && m.size <= m.pos.length)
    assert.equal(m.pos, first[i].pos)
    const points = m.pos.subarray(0, m.size)
    assert.ok(points.every(Number.isFinite))
    assert.ok(points.some((n, j) => Math.abs(n - copy[i][j]) > 0.01))
  })
})
test('Compressed model renders from several angles and shades without WebGL', () => {
  const raw = gunzipSync(readFileSync('public/island.bin'))
  const data = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)
  assert.throws(() => decode(data.slice(0, -10)), /Incomplete island/)
  const model = decode(data)
  assert.ok(model.size / 9 > 95000)
  const w = 370,
    h = 610
  function render(yaw, mood) {
    const buffer = { w, h, depth: new Float32Array(w * h).fill(-100), color: new Uint32Array(w * h) }
    raster(model, buffer, viewOf(home(w, h, null, false, yaw)), grade(mood))
    assert.ok(buffer.color.filter((x) => x !== 0).length > 28000)
    return buffer.color
  }
  const day = render(0, 0),
    night = render(0, 2),
    turned = render(0.93, 0)
  assert.ok(day.filter((x, i) => x !== night[i]).length > 27000)
  assert.ok(day.filter((x, i) => !!x !== !!turned[i]).length > 8000)
})

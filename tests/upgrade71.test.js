import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { network } from '../src/atlas/graph.js'
import { get, all, sights, credits, imageFor } from '../src/atlas/catalog.js'
import { endpointPatch } from '../src/atlas/endpoints.js'
import { compareStops, shouldSetAside } from '../src/atlas/detours.js'
import { naturalModels, studyThumb } from '../src/atlas/nature.js'
import { life } from '../src/world/life.js'
const fixture = JSON.parse(fs.readFileSync('examples/Matara-Jaffna.json')).trip
test('Changing Jaffna to Colombo starts a direct route and explicitly restores only coastal visits on request', () => {
  const replacement = endpointPatch(fixture, { to: 'colombo' })
  const trip = { ...fixture, ...replacement }
  assert.equal(shouldSetAside(fixture, replacement, false), true)
  assert.equal(shouldSetAside(fixture, endpointPatch(fixture, { to: 'jaffna' }), false), false)
  assert.equal(shouldSetAside(fixture, endpointPatch(fixture, {}, true), true), false)
  const raw = gunzipSync(fs.readFileSync('public/roads.bin'))
  const graph = network(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength))
  const plan = (stops) =>
    graph.route({
      stops: ['matara', ...stops.map((s) => s.id), 'colombo'].map(get),
      walk: false,
      avoid: false,
    })
  const km = (r) => (r.legs.reduce((n, l) => n + l.meters, 0) / 1000).toFixed(1)
  const direct = plan([])
  const { matches, far } = compareStops(trip, fixture.stops, direct)
  assert.equal(km(plan(fixture.stops)), '431.2')
  assert.equal(km(direct), '166.1')
  assert.equal(km(plan(matches)), '171.2')
  assert.equal(far[0].p.name, 'Galewela Fair')
  assert.ok(far[0].distance > 100000)
  assert.deepEqual(matches, fixture.stops.slice(0, -1))
  assert.equal(matches[2].uid, fixture.stops[2].uid)
  assert.deepEqual(compareStops(trip, [...fixture.stops].reverse(), direct).matches, matches)
  const locked = fixture.stops.map((x) => ({ ...x, locked: true })).reverse()
  assert.deepEqual(compareStops(trip, locked, direct).matches, locked.slice(1))
  assert.equal(compareStops(trip, [], direct), null)
})
test('All the Matara to Colombo example locations have locally credited photographs', () => {
  const trip = JSON.parse(fs.readFileSync('examples/Matara-Colombo.json')).trip
  for (const p of [trip.from, ...trip.stops.map((s) => s.id), trip.to].map(get)) {
    const id = imageFor(p)
    assert.ok(credits[id] && credits[id][2] && credits[id][3], p.name)
    assert.ok(fs.statSync('public/art/' + id + '.webp').size > 1024)
  }
  for (const p of [...sights, ...all].filter((p) => imageFor(p)?.startsWith('pc71-'))) {
    const c = credits[imageFor(p)]
    assert.ok(c[1] && c[2] && c[3])
    assert.equal(new URL(c[5]).host, 'commons.wikimedia.org')
  }
})
test('Waterfall previews, animal habitats and zoo gates have independent, local scene references', () => {
  const falls = sights.filter((p) => p.kind === 'Waterfall')
  assert.equal(falls.length, 122)
  const models = new Set(falls.map((p) => naturalModels(p)[0]))
  assert.ok(models.size >= 120)
  for (const p of sights.filter((p) => naturalModels(p).length))
    assert.ok(fs.existsSync('public' + studyThumb(p)), p.id)
  assert.equal(naturalModels(get('n1105822183'))[0], 'elephant')
  assert.equal(naturalModels(get('n3497082508'))[0], 'pinnawala')
  assert.equal(naturalModels(get('n3301935943'))[0], 'dunhinda')
})
test('Island zoom adds six animated clearings and clears the reused buffers when zooming out', () => {
  const tick = life()
  let frames = tick(0, 1)
  assert.ok(frames.slice(10).every((m) => m.size === 0))
  frames = tick(0, 2)
  assert.equal(frames.length, 16)
  const vertices = frames.slice(10).map((m) => m.pos.slice(0, m.size))
  frames = tick(1, 2)
  for (let [i, m] of frames.slice(10).entries()) {
    assert.ok(m.size > 0 && m.size % 9 === 0 && m.size <= m.pos.length)
    assert.ok(m.pos.every(Number.isFinite))
    assert.ok(vertices[i].some((val, j) => Math.abs(m.pos[j] - val) > 0.01))
  }
  assert.ok(
    tick(1, 1)
      .slice(10)
      .every((m) => m.size === 0),
  )
})

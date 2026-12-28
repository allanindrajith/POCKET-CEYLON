import test from 'node:test'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { newReadings, recordedByPlace, fieldNote, readings } from '../src/fieldNotes.js'
import { byId } from '../src/wonders/catalog.js'
import { get } from '../src/atlas/catalog.js'
import { cascades } from '../src/atlas/nature.js'
import { behaviours, optionsFor, behaviourTrack } from '../src/wonders/behaviour.js'
import { currents } from '../src/wonders/rapids.js'
import { species } from '../src/wonders/animals.js'

test('All wildlife subjects share stationary controls in both viewers', () => {
  assert.deepEqual(Object.keys(behaviours).sort(), [...species].sort())
  assert.equal(species.length, 12)
  for (const id of species) {
    const a = optionsFor(id)
    assert.ok(a.length >= 4)
    assert.equal(a[0], 'Natural rhythm')
    assert.equal(a.at(-1), 'Rest')
    assert.equal(new Set(a).size, a.length)
    assert.ok(!a.some((v) => /walk|run|pace/i.test(v)))
  }
})

test('Interrupted gestures keep their phase and never add up to more than one pose', () => {
  const track = behaviourTrack('elephant')
  track(0, { action: 'Drink' })
  assert.equal(track(3, { action: 'Drink' }).Drink, 1)
  const next = track(3, { action: 'Dust bath' })
  assert.equal(next.elapsed.Drink, 3)
  assert.equal(next.elapsed['Dust bath'], 0)
  assert.equal(next.Drink, 1)
  let t = 3
  for (const action of ['Ear fan', 'Rest', 'Drink', 'Smell the air', 'Rest']) {
    const weights = track((t += 0.2), { action })
    const sum = optionsFor('elephant').reduce((s, k) => s + weights[k], 0)
    assert.ok(Math.abs(sum - 1) < 1e-9)
    assert.ok(weights.elapsed.Drink > 2.9)
  }
  assert.equal(track(t + 1, { action: 'Rest' }).Rest, 1)
  assert.equal(behaviourTrack('elephant')(0, {}).auto, 1)
})

test('Flow adjustments are continuous, including a paused frame and a resumed tab', () => {
  const s = { animate: [], uniforms: {} }
  const clock = currents(s)
  const frame = (t, flow) => {
    s.animate[0](t, { flow })
    return clock.now.value
  }
  assert.equal(frame(120, 1), 120)
  assert.equal(frame(120, 1.45), 120)
  assert.ok(frame(120.1, 1.45) < 120.12)
  const a = frame(120.2, 1.45)
  const b = frame(120.3, 0.66)
  assert.ok(a < b && b - a < 0.15)
  assert.ok(frame(750, 1) < b + 0.3)
})

test('Each local script has a recording and every named waterfall resolves to the same track in both galleries', () => {
  assert.equal(Object.keys(newReadings).length, 12)
  assert.equal(Object.keys(readings).length, 21)
  for (const [id, text] of Object.entries(readings)) {
    assert.ok(statSync('public/audio/' + id + '.mp3').size > 12000)
    assert.ok(text.length > 48)
  }
  for (const [key, id] of Object.entries(recordedByPlace)) {
    const place = get(key)
    assert.ok(place, key)
    assert.equal(fieldNote(place)?.id, id, key)
  }
  for (const [key, id] of Object.entries(cascades)) {
    assert.equal(fieldNote(get(key), byId[id]).id, id)
    assert.equal(fieldNote(null, byId[id]).id, id)
  }
  assert.equal(fieldNote(null, byId.elephant).id, 'minneriya')
  assert.equal(fieldNote(null, byId.leopard).id, null)
  assert.equal(fieldNote(null, byId['sri-pada']).id, 'sri-pada')
  assert.equal(fieldNote({ id: 'unmapped', name: 'Custom pin' }), null)
})

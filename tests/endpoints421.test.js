import { scenicNodes } from '../src/atlas/raised.js'
import { get } from '../src/atlas/catalog.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compose, fresh, visit } from '../src/atlas/plans.js'
import { exactEndpoint, endpointPatch } from '../src/atlas/endpoints.js'
import { dragGesture, mapWheel, wheelFactor } from '../src/world/input.js'

test('Done commits precise route names in one action, including aliases and both local scripts', () => {
  for (const [id, names] of Object.entries({
    matara: ['Matara', '  MaTaRa   ', 'මාතර', 'MatHaRa'],
    matale: ['Matale', 'මාතලේ'],
    colombo: ['Colombo', 'Kolamba', 'කොළඹ', 'கொழும்பு'],
    nuwaraeliya: ['Nuwara Eliya', 'nuwareliya'],
    kandy: ['Kandy'],
    galle: ['Galle'],
    green: ['Galle Face Green'],
    pettah: ['Petta street', 'පිටකොටුව'],
  }))
    for (const value of names) assert.equal(exactEndpoint(value)?.id, id, value)
  assert.equal(exactEndpoint('5.94782, 80.54829').id, '@8054829,594782')
})
test('A partial, empty, unknown or ambiguous query cannot silently change the trip', () => {
  for (const q of ['', '  ', 'Ma', 'Mat', 'colom', 'unlisted 890011', 'Bus Stop', 'ATM']) {
    assert.equal(exactEndpoint(q), null, q)
  }
})
test('A reversal is atomic and preserves day structure and intentionally repeated stops', () => {
  const original = compose(['matara', 'colombo'], 'Matara to Colombo')
  original.days = 3
  original.stops = [
    visit('green', 1, { locked: true, dwell: 62, note: 'first' }),
    visit('galle', 1),
    visit('green', 2, { note: 'return' }),
  ]
  const before = structuredClone(original)
  const reversed = { ...original, ...endpointPatch(original, {}, true) }
  assert.deepEqual(original, before)
  assert.deepEqual(
    reversed.stops.map((s) => s.uid),
    before.stops.map((s) => s.uid).reverse(),
  )
  assert.deepEqual(
    reversed.stops.map((s) => s.day),
    [2, 3, 3],
  )
  assert.equal(reversed.name, 'Colombo to Matara')
  assert.deepEqual({ ...reversed, ...endpointPatch(reversed, {}, true) }, original)
})
test('Edits preserve custom titles and reject identical endpoints', () => {
  const r = compose(['matara', 'colombo'], 'My family weekend')
  assert.equal(endpointPatch(r, { from: 'colombo' }), null)
  const after = { ...r, ...endpointPatch(r, { to: 'kandy' }, true) }
  assert.equal(after.from, 'kandy')
  assert.equal(after.to, 'matara')
  assert.equal(after.name, r.name)
  const half = { ...fresh(), from: 'jaffna' }
  assert.equal(endpointPatch(half, {}, true).to, 'jaffna')
})
test('A changed sample trip updates its name without putting a private point in it', () => {
  const r = compose(['matara', 'colombo'], 'Matara to Colombo')
  assert.equal(endpointPatch(r, { to: 'nuwaraeliya' }).name, 'Matara to Nuwara Eliya')
  const changed = endpointPatch({ ...r, retainPin: true }, { from: '~8054829,594782:Personal address' })
  assert.equal(changed.name, 'My Sri Lanka journey')
  assert.equal(changed.retainPin, false)
})
test('Planner keeps pan-first input and wheel behaviour on normal and inverted views', () => {
  for (const pan of [true, false]) {
    assert.equal(dragGesture('planner', 0, false, pan), pan ? 'pan' : 'orbit')
    assert.equal(dragGesture('planner', 2, false, pan), 'orbit')
    assert.equal(dragGesture('planner', 1, false, pan), 'pan')
    assert.equal(dragGesture('planner', 0, true, pan), 'pan')
  }
  for (const dy of [-146, 30, 150, 330]) assert.equal(mapWheel('planner', dy, 0, 600), wheelFactor(dy))
})
test('Other models restore 4.1 left orbit, right and Shift pan and distinct wheel sensitivity', () => {
  for (const map of ['island', 'miniature', 'relief']) {
    assert.equal(dragGesture(map, 0, false, false), 'orbit')
    assert.equal(dragGesture(map, 2, false, false), 'pan')
    assert.equal(dragGesture(map, 0, true, false), 'pan')
  }
  assert.equal(mapWheel('island', 300), Math.exp(-170 * 0.00164))
  assert.equal(mapWheel('miniature', -320), Math.exp(120 * 0.002))
  assert.equal(mapWheel('relief', 230), Math.exp(-110 * 0.002))
  assert.equal(mapWheel('road', -300), Math.exp(160 * 0.003))
})

test('Recalculation preserves one A, one B and numbered stops, even with a missing origin', () => {
  const pending = (list) => scenicNodes(null, list.map(get), [], null).filter((q) => !q.city)
  const route = pending(['colombo', 'green', 'light', 'matara'])
  assert.deepEqual(Object.fromEntries(route.map((q) => [q.id, q.number])), {
    colombo: 'A',
    green: '1',
    light: '2',
    matara: 'B',
  })
  assert.equal(pending(['', 'matara'])[0].number, 'B')
  assert.equal(pending(['matara', ''])[0].number, 'A')
})

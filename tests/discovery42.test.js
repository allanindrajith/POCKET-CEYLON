import { test } from 'node:test'
import assert from 'node:assert/strict'
import { anchoredOffset, wheelFactor, bindMapInput } from '../src/world/input.js'
import { shift } from '../src/world/camera.js'
import { viewOf } from '../src/world/render.js'
import {
  get,
  find,
  source,
  districts,
  districtOf,
  atlasPoints,
  hasRoad,
  sights,
  areas,
} from '../src/atlas/catalog.js'
import { inCollection, discoveryOrder, recent, spotlights } from '../src/atlas/discovery.js'
import { field, story } from '../src/atlas/guide.js'
import { compose, ordered, validate } from '../src/atlas/plans.js'

test('Pan stays in screen pixels after orbit and tilt, at any magnification', () => {
  for (const yaw of [-1, 0.3, 1.4, 2.8])
    for (const pitch of [0.31, 0.84, 1.32])
      for (const k of [36, 89, 145]) {
        const cam = { yaw, pitch, k, cx: 412, cy: 395, x: 0.1, y: -0.3, z: 0.05 }
        const projection = () => viewOf(cam).at(1.5, -0.3, 0.65)
        const a = projection()
        shift(cam, 33, -46)
        const b = projection()
        assert.ok(Math.abs(b[0] - a[0] - 33) < 1e-6 && Math.abs(b[1] - a[1] + 46) < 1e-6)
      }
})
test('Wheel units are normalized, bounded and cursor remains anchored after a previous pan', () => {
  assert.equal(wheelFactor(1, 1), wheelFactor(16))
  assert.equal(wheelFactor(-2, 2, 360), wheelFactor(-210))
  assert.ok(wheelFactor(-1) > 1 && wheelFactor(1) < 1)
  for (const offset of [-127, 10, 72])
    for (const x of [16, 350, 730])
      for (const r of [0.55, 1.5, 3.3]) {
        const delta = x - 332 - offset
        assert.ok(Math.abs(332 + anchoredOffset(offset, x, 332, r) + delta * r - x) < 1e-8)
      }
})
test('Cancel, capture loss and window blur never select a marker or leave a drag active', () => {
  class Target extends EventTarget {
    dataset = {}
    ownerDocument
    focus() {}
    setPointerCapture() {}
    hasPointerCapture() {
      return true
    }
    releasePointerCapture() {}
    getBoundingClientRect() {
      return { left: 0, top: 0 }
    }
    send(type, x = 5) {
      this.dispatchEvent(
        Object.assign(new Event(type), {
          button: 0,
          buttons: 1,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: x,
          clientY: 19,
        }),
      )
    }
  }
  const win = new Target(),
    doc = new Target(),
    el = new Target()
  doc.defaultView = win
  el.ownerDocument = doc
  let dx = 0,
    taps = 0
  const off = bindMapInput(el, {
    pan: (x) => (dx += x),
    zoom() {},
    tap: () => {
      taps++
      return true
    },
  })
  for (const cancel of ['blur', 'lostpointercapture', 'pointercancel']) {
    el.send('pointerdown')
    el.send('pointermove', 6)
    assert.equal(el.dataset.gesture, undefined)
    el.send('pointermove', 15)
    assert.equal(el.dataset.gesture, 'pan')
    if (cancel === 'blur') win.send('blur')
    else el.send(cancel)
    el.send('pointermove', 46)
    el.send('pointerup', 46)
    assert.equal(el.dataset.gesture, undefined)
  }
  assert.equal(taps, 0)
  assert.equal(dx, 30)
  el.send('pointerdown')
  el.send('pointerup', 7)
  assert.equal(taps, 1)
  off()
})
test('Highlights and new guides span all districts with no repeated record', () => {
  assert.equal(spotlights.length, 181)
  assert.equal(recent.length, 105)
  for (const list of [spotlights, recent]) {
    assert.equal(new Set(list.map((p) => p.id)).size, list.length)
    assert.deepEqual([...new Set(list.map(districtOf))].sort(), districts)
    for (const p of list) assert.ok(get(p.id) === p && p.kind)
  }
  const rows = find('', true, Infinity, (p) => inCollection(p, 'Highlights'))
  assert.deepEqual(discoveryOrder(rows, 'Highlights'), spotlights)
  assert.equal(sights.length, 2530)
  assert.equal(new Set(atlasPoints.map((p) => p.id)).size, 21598)
})
test('New guides have primary sources, individual copy, local search and intentional durations', () => {
  const prose = new Set()
  for (const p of recent) {
    assert.ok(p.minutes === p.visit && p.visit > 0)
    assert.equal(new URL(source(p)).protocol, 'https:')
    assert.ok(field[p.id]?.length >= 55, p.id)
    prose.add(story(p, areas[p.area], []))
    assert.ok(find(p.name, true, Infinity).includes(p), p.name)
    if (p.entry) assert.ok(p.entrySource?.startsWith('https://www.openstreetmap.org/'))
    if (p.island) assert.ok(!hasRoad(p, false) && !hasRoad(p, true))
  }
  assert.equal(prose.size, recent.length)
  assert.equal(find('Wilpaththu')[0].id, 'w733519316')
  assert.equal(find('Adisham')[0].id, 'n5172559562')
  assert.equal(find('උඩවලව')[0].id, 'w409049428')
  assert.equal(find('Kumana National Park')[0].name.includes('Kumana'), true)
  assert.equal(find('Petta street')[0].id, 'pettah')
})
test('Old saved planner IDs reopen a single upgraded guide in itinerary order', () => {
  const upgrades = recent.filter((p) => p.former)
  assert.equal(upgrades.length, 24)
  for (const p of upgrades) {
    assert.equal('t' + p.src, p.id)
    assert.equal(atlasPoints.filter((r) => r.src === p.src).length, 1, p.id)
    const ids = ['matara', p.id, 'colombo']
    assert.deepEqual(
      ordered(validate(compose(ids, 'Old trip'))).map((p) => p.id),
      ids,
    )
  }
})

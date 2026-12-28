import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import {
  get,
  hasRoad,
  find,
  sights,
  districtOf,
  districts,
  source,
  atlasPoints,
} from '../src/atlas/catalog.js'
import { inCollection } from '../src/atlas/discovery.js'
import { dayTrips } from '../src/atlas/dayTrips.js'
import { alternatives } from '../src/atlas/quick.js'
import { compose, validate, ordered, schedule } from '../src/atlas/plans.js'
import { network } from '../src/atlas/graph.js'
test('Island finds include new and distinct map records across every district', () => {
  const list = sights.filter((p) => inCollection(p, 'Island finds'))
  assert.equal(list.length, 150)
  assert.deepEqual([...new Set(list.map(districtOf))].sort(), districts)
  for (const p of list) {
    assert.equal(atlasPoints.filter((q) => q.src === p.src).length, 1, p.name)
    assert.ok(p.confirmVisit && p.minutes === p.visit)
    assert.match(source(p), /^https:\/\/www\.openstreetmap\.org\/(way|node)\/\d+$/)
    assert.ok(find(p.name, false, Infinity).includes(p), p.name)
  }
  assert.equal(find('සෙම්බුවත්ත')[0].id, 'w397127869')
  assert.equal(find('Sembuwatta')[0].id, 'w397127869')
  assert.ok(list.some((p) => !hasRoad(p, false)))
})
test('Spelling hints tolerate omitted, swapped, inserted and substituted letters without changing an endpoint', () => {
  for (const q of ['sigirya', 'sigiirya', 'sigiriyaq', 'sigiriua'])
    assert.ok(
      alternatives(q).some((p) => p.id === 'sigiriya'),
      q,
    )
  assert.deepEqual(alternatives('el'), [])
  assert.deepEqual(alternatives('a'.repeat(130)), [])
})
test('Every day trip and each single-stop omission computes on the bundled car graph', () => {
  const g = network(Uint8Array.from(gunzipSync(readFileSync('public/roads.bin'))).buffer)
  assert.equal(new Set(dayTrips.map((x) => x.title)).size, 15)
  for (const { title, ids, cover } of dayTrips) {
    assert.ok(ids.includes(cover) && get(cover).photo)
    assert.equal(new Set(ids).size, ids.length)
    for (const skip of [null, ...ids.slice(1, -1)]) {
      const order = ids.filter((id) => id !== skip)
      const trip = validate(compose(order, title))
      const route = g.route({ stops: ordered(trip) })
      assert.deepEqual(route.via, order)
      const sc = schedule(trip, route)
      assert.equal(sc.visits.length, order.length - 2)
      assert.ok(sc.meters > 0 && sc.elapsed > sc.travel && sc.elapsed < 12 * 3600, title)
    }
  }
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { get, all, sights, corridor, atlasPoints } from '../src/atlas/catalog.js'
import {
  compose,
  offers,
  ordered,
  validate,
  sanitise,
  schedule,
  clock,
  moment,
  visit,
  duration,
  textPlan,
  fits,
} from '../src/atlas/plans.js'
import { network } from '../src/atlas/graph.js'
import registry from '../src/atlas/registry.json' with { type: 'json' }
const unpack = (f) => gunzipSync(readFileSync('public/' + f + '.bin'))
const g = network(Uint8Array.from(unpack('roads')).buffer)
const points = ['matara', 'colombo']
function plan(ids, avoid = false) {
  const t = { ...compose(ids, 'Road test'), avoid }
  const road = g.route({ stops: ordered(t), avoid })
  const sc = schedule(t, road)
  const list = g.suggest({ route: road, pool: corridor(road, new Set(ids), false), avoid })
  const result = offers(list, t, sc, sc.travel)
  return { t, road, sc, result }
}
test('Area, sight and planner records resolve. Every scene has local geometry data and a thumbnail', () => {
  const recipes = JSON.parse(unpack('streets'))
  assert.equal(all.length, 189)
  assert.equal(sights.filter((p) => ![42, 50].includes(p.edition)).length, 2275)
  assert.equal(sights.length, 2530)
  assert.equal(
    atlasPoints.length - sights.filter((p) => [42, 50].includes(p.edition) && !p.former).length,
    21367,
  )
  assert.equal(atlasPoints.length, 21598)
  assert.equal(Object.keys(registry).length, all.length + sights.length)
  const taken = new Set()
  for (const p of [...all, ...sights]) {
    const [i, id] = registry[p.id],
      j = i - all.length
    assert.ok(get(id) && recipes[p.id]?.length >= 5)
    assert.ok(!taken.has(i))
    taken.add(i)
    assert.ok(existsSync('public/art/' + (j < 0 ? 'v' + i : 'm' + Math.floor(j / 36)) + '.webp'))
  }
})
test('Matara to Colombo, both insertion orders, onward legs, genuine coastal alternative and reverse', () => {
  const fast = plan(points),
    coast = plan(['matara', 'galle', 'colombo'], true)
  assert.ok(Math.abs(fast.sc.travel - coast.sc.travel) > 500)
  assert.equal(fast.sc.visits.length, 0)
  assert.ok(fast.road.legs[0].toll)
  assert.ok(coast.road.legs.every((x) => !x.toll))
  const beach = 'w195275709'
  for (const r of [fast, coast]) {
    for (const id of [beach, 'light']) assert.ok(r.result.featured.some((p) => p.id === id))
  }
  const lighthouseFirst = plan(['matara', 'light', 'colombo']),
    beachFirst = plan(['matara', beach, 'colombo'])
  assert.equal(lighthouseFirst.result.all.find((x) => x.id === beach).leg, 1)
  assert.equal(beachFirst.result.all.find((x) => x.id === 'light').leg, 0)
  const ids = ['matara', 'light', beach, 'colombo']
  for (const list of [ids, ids.slice().reverse()]) {
    const { sc, road, t } = plan(list)
    assert.deepEqual(road.via, list)
    assert.equal(road.legs.length, 3)
    assert.equal(sc.visits.length, 2)
    assert.ok(road.legs.every((l) => l.points.length > 12 && l.seconds > 0))
    for (let i = 0; i < road.legs.length; i++) {
      const leg = road.legs[i]
      assert.deepEqual(leg.points[0].slice(0, 2), [leg.a.x, leg.a.y])
      assert.deepEqual(leg.points.at(-1).slice(0, 2), [leg.b.x, leg.b.y])
      if (i) assert.deepEqual(road.legs[i - 1].b, leg.a)
    }
    for (const v of sc.visits) {
      const hold = moment(sc, ((v.at + v.until) * 0.5 - sc.start) / sc.elapsed)
      assert.equal(hold.e.stop.uid, v.stop.uid)
    }
    assert.equal(moment(sc, 1).clock, clock(sc.end))
    assert.deepEqual(
      ordered(validate(t)).map((x) => x.id),
      list,
    )
  }
})
test('A budget charges all visits once, a second too much fails, removing restores the allowance', () => {
  const t = compose(points, 'Test'),
    base = 5000
  const current = { travel: base, access: 0, dwell: 0, margin: Infinity, events: [], start: 0 }
  assert.equal(offers([], t, current, base).remaining, 2700)
  assert.ok(fits(2700, 2700))
  assert.ok(!fits(2701, 2700))
  assert.ok(!fits(2700, 1800))
  assert.equal(offers([], t, { ...current, travel: base + 720, access: 480, dwell: 1500 }, base).remaining, 0)
  assert.equal(offers([], t, current, base).remaining, 2700)
})
test('Draft, named backup and anonymous export do not expose a retained location without opt-in', () => {
  const p = '@8054829,594782!18^258524',
    v = visit('light', 1, { note: 'private memo' })
  const t = validate({
    ...compose(points, 'Drive'),
    from: p,
    retainPin: true,
    stops: [v],
    note: 'private text',
  })
  assert.equal(sanitise(t).from, p)
  const json = JSON.stringify(sanitise(t, false, false)) + textPlan(t, null, false)
  for (const value of ['8054829', '594782', '258524', 'private memo', 'private text'])
    assert.ok(!json.includes(value))
  assert.equal(sanitise(t, false).to, 'colombo')
})

test('A return to the same viewpoint stays a second visit in a loop', () => {
  const ids = ['matara', 'light', 'w195275709', 'light', 'matara']
  const t = compose(ids, 'Return visits')
  const route = g.route({ stops: ordered(t) })
  const sc = schedule(t, route)
  assert.deepEqual(route.via, ids)
  assert.equal(sc.visits.length, 3)
  assert.notEqual(sc.visits[0].stop.uid, sc.visits[2].stop.uid)
  assert.ok(sc.visits[0].until < sc.visits[2].at)
  assert.equal(moment(sc, 1).clock, clock(sc.end))
  assert.deepEqual(
    ordered(validate(t)).map((p) => p.id),
    ids,
  )
})

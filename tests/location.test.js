import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { network } from '../src/atlas/graph.js'
import {
  get,
  atlasPoints,
  labels,
  all,
  sights,
  districtOf,
  districts,
  parseCoordinates,
  hasRoad,
  find,
  validPoint,
  categoryFor,
  gpsPoint,
  closestTown,
  geographic,
} from '../src/atlas/catalog.js'
import { locateDevice } from './legacy-fix.js'
import { compose, ordered, validate, textPlan } from '../src/atlas/plans.js'
const sample = (accuracy = 8, latitude = 5.94782, longitude = 80.54829) => ({
  timestamp: Date.now(),
  coords: { latitude, longitude, accuracy },
})
function receiver(geo, params = {}, env = {}) {
  const messages = []
  const cancel = locateDevice(
    { navigator: { geolocation: geo }, isSecureContext: true, ...env },
    (event) => messages.push(event),
    params,
  )
  return { messages, cancel }
}
test('Fresh fixes beat coarse readings. The watcher is released even for a synchronous provider', () => {
  let passed = []
  const res = receiver({
    watchPosition(ok, err, options) {
      assert.equal(options.maximumAge, 0)
      assert.ok(options.enableHighAccuracy)
      ok(sample(550))
      ok(sample(1400))
      ok(sample(13.1))
      ok(sample(4))
      return 0
    },
    clearWatch: (id) => passed.push(id),
  })
  assert.deepEqual(passed, [0])
  assert.deepEqual(
    res.messages.map((x) => x.point.accuracy),
    [550, 14, 4],
  )
  assert.ok(res.messages.at(-1).done)
  const coord = res.messages.at(-1).point
  assert.deepEqual(geographic(coord), { latitude: 5.94782, longitude: 80.54829 })
  assert.equal(closestTown(coord).name, 'Matara')
})
test('A late callback cannot replace a user selection', () => {
  let send,
    cleared = false
  const r = receiver({
    watchPosition(ok) {
      send = ok
      return 18
    },
    clearWatch(id) {
      cleared = id === 18
    },
  })
  r.cancel()
  send(sample())
  assert.equal(cleared, true)
  assert.deepEqual(r.messages, [])
})
test('Denial, insecure context, missing API, blocked frames, invalid and outside fixes are distinct', () => {
  let count = 0
  const denied = {
    getCurrentPosition(ok, fail) {
      count++
      fail({ code: 1 })
    },
  }
  assert.equal(receiver(denied).messages[0].error, 'denied')
  assert.equal(receiver(denied, {}, { isSecureContext: false }).messages[0].error, 'insecure')
  assert.equal(
    receiver(denied, {}, { document: { permissionsPolicy: { allowsFeature: () => false } } }).messages[0]
      .error,
    'restricted',
  )
  assert.equal(count, 1)
  assert.equal(receiver(null).messages[0].error, 'unsupported')
  assert.equal(
    receiver({
      getCurrentPosition(ok) {
        ok(sample(10, 51, -12))
      },
    }).messages[0].error,
    'outside',
  )
  assert.equal(
    receiver({
      getCurrentPosition(ok) {
        ok({ ...sample(), timestamp: 1 })
      },
    }).messages[0].error,
    'stale',
  )
  assert.equal(
    receiver({
      getCurrentPosition(ok) {
        ok(sample(12, NaN, 80))
      },
    }).messages[0].error,
    'stale',
  )
})
test('Device fallback is tried once on failure and watch timeout keeps the best reading', async () => {
  let calls = 0
  const res = receiver({
    getCurrentPosition(ok, err, opt) {
      calls++
      if (opt.enableHighAccuracy) err({ code: 2 })
      else ok(sample(90))
    },
  })
  assert.equal(calls, 2)
  assert.equal(res.messages.at(-1).point.accuracy, 90)
  let cleared = 0
  const slow = receiver(
    {
      watchPosition(ok) {
        ok(sample(215))
        return 1
      },
      clearWatch: () => cleared++,
    },
    { wait: 20, fallback: 10 },
  )
  const none = receiver(
    {
      watchPosition() {
        return 3
      },
      clearWatch: () => cleared++,
    },
    { wait: 20 },
  )
  await new Promise((r) => setTimeout(r, 60))
  assert.equal(slow.messages.at(-1).done, true)
  assert.equal(none.messages[0].error, 'timeout')
  assert.equal(cleared, 2)
})
test('Latitude and longitude, reversed pair, and pasted URL resolve locally. Reject bad pins', () => {
  const p = get('@8054829,594782')
  for (const line of [
    '5.94782, 80.54829',
    '80.54829 5.94782',
    'geo:5.94782,80.54829',
    'https://maps.google.com/?q=5.94782%2C80.54829',
    'https://www.google.com/maps/@6.2,80.6,15z/data=!3d5.94782!4d80.54829',
  ])
    assert.deepEqual(parseCoordinates(line), p)
  for (const line of [
    'https://www.google.com/maps/@5.94782,80.54829,15z',
    '1234567',
    '5,90',
    '-1, 80.23',
    '-5.94782,80.54829',
    '12:46',
    '5.94,80.56bad',
  ])
    assert.equal(parseCoordinates(line), null)
  assert.equal(get('@8054829,594782!0'), undefined)
})
test('New catalogue keeps named places accessible in each district and preserves previous bookmark and trip IDs', () => {
  const prev = JSON.parse(readFileSync('tools/seed.json', 'utf8'))
  for (const p of [...prev.places, ...Object.values(prev.areas)]) assert.equal(get(p.id).src, p.src)
  for (const row of JSON.parse(readFileSync('tools/settlements.json', 'utf8')))
    assert.equal(get('t' + row[6]).x, row[1])
  assert.equal(districts.length, 25)
  assert.ok(atlasPoints.length > 20000 && all.length >= 150 && sights.length > 2000)
  assert.equal(new Set(atlasPoints.map((p) => p.id)).size, atlasPoints.length)
  for (const p of atlasPoints) {
    assert.ok(
      validPoint(p) &&
        districts.includes(districtOf(p)) &&
        p.name &&
        Number.isInteger(p.road) &&
        p.road >= 0 &&
        p.road <= 3,
      p.name,
    )
    assert.equal(get(p.id), p)
  }
  for (const d of districts) {
    const arr = atlasPoints.filter((p) => districtOf(p) === d)
    for (const k of ['Areas', 'Towns', 'Sights', 'Transport'])
      assert.ok(
        arr.some((p) => categoryFor(p) === k && hasRoad(p, false)),
        d + ' ' + k,
      )
    assert.ok(arr.filter((p) => p.kind).length >= 15)
  }
  assert.ok(labels.length > 6000)
})
test('Ranking recognises district, spelling variants, local scripts and categories', () => {
  for (const [term, id] of [
    ['Mathara', 'matara'],
    ['Matale', 'matale'],
    ['Galle', 'galle'],
    ['ඇල්ල', 'ella'],
    ['மாத்தறை', 'matara'],
    ['කොළඹ', 'colombo'],
    ['Kolamba', 'colombo'],
    ['Ambuluwawa', 'w1165925845'],
    ['Petta street', 'pettah'],
    ['Bambarakanda Falls', 'n6533610497'],
  ]) {
    assert.equal(find(term, true)[0].id, id, term)
  }
  assert.equal(find('Matara bus station', true)[0].district, 'Matara')
  assert.equal(find('Matara bus station', true)[0].town, 'Bus station')
  assert.ok(find('Kandy', true, Infinity).length > 100)
  assert.ok(find('Ella', true, Infinity, (p) => districtOf(p) === 'Badulla').length > 10)
})
const raw = gunzipSync(readFileSync('public/roads.bin'))
const road = network(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength))
test('Road flags agree with the offline graph on every directory point in both modes', () => {
  for (const p of atlasPoints) {
    for (const walk of [false, true])
      assert.equal(hasRoad(p, walk), !p.island && !!road.snap(p, walk, walk ? 270 : 650), p.name)
  }
})
test('GPS and nearest road stay separate through routing, validation and private export', () => {
  const p = gpsPoint(8054829, 594782, 12)
  const t = validate(compose([p.id, 'ella'], 'My morning'))
  assert.equal(get(t.from).gps, true)
  assert.equal(get(t.from).accuracy, 12)
  const approach = road.approach({ p })
  assert.ok(approach.match.gap > 0 && approach.match.gap <= 210)
  const route = road.route({ stops: ordered(t) })
  assert.deepEqual(route.legs[0].a, approach.match)
  assert.equal(get(t.from).y, 594782)
  assert.ok(!textPlan(t, null, false).includes('5.94782'))
  assert.ok(textPlan(t, null, true).includes('5.94782'))
  assert.equal(road.approach({ p: get('@8189000,872000') }).match, null)
})
test('Driving paths for all 25 districts use real approaches, including newly selectable stops', () => {
  let legs = 0
  for (const d of districts) {
    const start = all.find((p) => p.d === d && hasRoad(p, false))
    const stop = atlasPoints.find(
      (p) =>
        districtOf(p) === d &&
        p.town &&
        p.category === 'Transport' &&
        hasRoad(p, false) &&
        Math.hypot(p.x - start.x, p.y - start.y) > 700,
    )
    const end = sights.find(
      (p) =>
        districtOf(p) === d &&
        p.edition === 3 &&
        hasRoad(p, false) &&
        Math.hypot(p.x - stop.x, p.y - stop.y) > 700,
    )
    assert.ok(start && stop && end, d)
    const r = road.route({ stops: [start, stop, end] })
    for (const leg of r.legs) {
      assert.ok(leg.meters > 0 && leg.seconds > 0 && leg.points.length > 1, d)
      legs++
    }
  }
  assert.equal(legs, 50)
})

test('A 90-second cached city never wins over two fresh Matara observations', () => {
  let send,
    cleaned = 0
  const t = 1760000000000
  const { messages } = receiver(
    {
      watchPosition(fn) {
        send = fn
        return 42
      },
      clearWatch(i) {
        assert.equal(i, 42)
        cleaned++
      },
    },
    { now: () => t },
  )
  send({ ...sample(22, 6.9271, 79.8612), timestamp: t - 90000 })
  assert.equal(messages.length, 0)
  send({ ...sample(12), timestamp: t - 4 })
  assert.equal(messages.at(-1).waiting, true)
  send({ ...sample(12), timestamp: t })
  assert.equal(messages.at(-1).point.x, 8054829)
  assert.equal(messages.at(-1).point.y, 594782)
  assert.equal(messages.at(-1).done, true)
  assert.deepEqual(messages.at(-1).stats.rejections, ['stale'])
  assert.equal(cleaned, 1)
  send({ ...sample(1, 6.9271, 79.8612), timestamp: t })
  assert.equal(messages.length, 2)
})
test('Conflicting towns trigger review. Two fresh nearby observations resolve it without averaging', () => {
  let send
  const t = 1760000000000
  const { messages } = receiver(
    {
      watchPosition(fn) {
        send = fn
        return 1
      },
      clearWatch() {},
    },
    { now: () => t },
  )
  send({ ...sample(7, 6.9271, 79.8612), timestamp: t - 50 })
  send({ ...sample(12), timestamp: t - 25 })
  assert.ok(messages.at(-1).stats.conflict)
  assert.ok(messages.at(-1).waiting)
  send({ ...sample(10), timestamp: t })
  assert.equal(messages.at(-1).point.y, 594782)
  assert.equal(messages.at(-1).stats.conflict, false)
  assert.ok(messages.at(-1).done)
})
test('Hidden tabs release a coarse watch. Late fixes and implausible timestamps are ignored', () => {
  let send,
    hide,
    cleared = 0
  const t = 1760000000000
  const document = {
    hidden: false,
    addEventListener(k, f) {
      hide = f
    },
    removeEventListener() {},
  }
  const { messages } = receiver(
    {
      watchPosition(fn) {
        send = fn
        return 1
      },
      clearWatch() {
        cleared++
      },
    },
    { now: () => t },
    { document },
  )
  for (const stamp of [undefined, NaN, 0, t - 15001, t + 5000]) send({ ...sample(20), timestamp: stamp })
  assert.equal(messages.length, 0)
  send({ ...sample(3000), timestamp: t })
  assert.equal(messages[0].point.accuracy, 3000)
  assert.ok(messages[0].waiting)
  document.hidden = true
  hide()
  send({ ...sample(11), timestamp: t })
  assert.equal(messages.at(-1).error, 'unavailable')
  assert.equal(cleared, 1)
})
test('Road segment choices, projected partial-edge time, explicit alternative and reverse path', () => {
  const p = { x: 8054829, y: 594782, id: '@8054829,594782!18', custom: true }
  const check = road.approach({ p })
  assert.equal(check.match.gap, 4)
  assert.equal(check.options.length, 3)
  assert.ok(check.ambiguous)
  for (const q of check.options) {
    const site = { ...p, edge: q.edge }
    for (const stops of [
      [site, get('galle')],
      [get('galle'), site],
    ]) {
      const l = road.route({ stops }).legs[0]
      const vertex = stops[0] === site ? l.points[0] : l.points.at(-1)
      assert.deepEqual(vertex.slice(0, 2), [q.x, q.y])
      assert.ok(l.meters > 0 && l.seconds > 0)
      assert.equal(l.points.at(-1)[3], l.seconds)
    }
  }
})

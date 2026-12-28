import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { network } from '../src/atlas/graph.js'
import { guide } from '../src/places.js'
import {
  classic,
  get,
  all,
  areas,
  labels,
  sights,
  credits,
  source,
  find,
  near,
  point,
  travel,
  corridor,
  coordinate,
  validPoint,
  inArea,
  routes,
  isPettah,
} from '../src/atlas/catalog.js'
import {
  fresh,
  visit,
  compose,
  ordered,
  schedule,
  clock,
  duration,
  offers,
  timeAdded,
  fits,
  validate,
  moment,
  importTrip,
  textPlan,
  migrate,
  resumeProgress,
} from '../src/atlas/plans.js'
import { windowStatus, sunset } from '../src/atlas/windows.js'
import { story } from '../src/atlas/guide.js'
const raw = gunzipSync(readFileSync('public/roads.bin'))
const road = network(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength))
const trip = (ids, walk = false) => compose(ids, ids.join(' to '), walk)
const run = (t) => road.route({ stops: ordered(t), walk: t.walk, avoid: t.avoid })
const main = trip(['matara', 'nuwaraeliya']),
  rt = run(main),
  sc = schedule(main, rt)
const suggestions = (t, r) =>
  road.suggest({ route: r, pool: corridor(r, new Set(ordered(t).map((p) => p.id)), t.walk), walk: t.walk })
const list = suggestions(main, rt)
const close = (a, b, eps = 0.001) => assert.ok(Math.abs(a - b) < eps, a + ' ≠ ' + b)
test('Coverage is counted by canonical ID and a shared sight appears only once', () => {
  assert.equal(new Set(all.map((a) => a.pr)).size, 9)
  assert.equal(new Set(all.map((a) => a.d)).size, 25)
  assert.ok(all.length >= 75 && sights.length >= 500)
  for (const a of all) {
    const ps = inArea(a.id)
    assert.equal(a.count, ps.length)
    assert.ok(ps.length >= 5 && all.filter((b) => b.d === a.d).length >= 2, a.name)
    assert.ok(
      validPoint(a) &&
        ps.every((p) => a.bounds[0] <= p.x && a.bounds[2] >= p.x && a.bounds[1] <= p.y && a.bounds[3] >= p.y),
    )
  }
  assert.ok(areas.colombo.count >= 25 && areas.matara.count >= 15 && areas.nuwaraeliya.count >= 15)
  assert.equal(
    new Set([...sights, ...all, ...labels].map((p) => p.id)).size,
    sights.length + all.length + labels.length,
  )
  assert.equal(new Set(sights.map((p) => p.x + '|' + p.y)).size, sights.length)
  assert.equal(new Set(sights.map((p) => p.src)).size, sights.length)
})
test('Map sources, guide text, thumbnails, credit fields and entrances are present where specified', () => {
  for (const p of sights) {
    assert.ok(validPoint(p) && areas[p.area] && p.name && p.visit > 0 && p.src, p.name)
    assert.equal(new URL(source(p)).protocol, 'https:')
    assert.ok(story(p, areas[p.area], near(p)).length > 50)
    if (p.entry) assert.ok(validPoint({ x: p.entry[0], y: p.entry[1] }))
    if (p.photo)
      assert.ok(
        existsSync('public/art/' + p.photo + '.webp') && (!p.photo.startsWith('p') || credits[p.photo]),
      )
  }
  for (const [id, c] of Object.entries(credits))
    assert.ok(
      c[1] &&
        c[2] &&
        c[3] &&
        (c[4] || c[3] === 'Public domain') &&
        new URL(c[5]).hostname === 'commons.wikimedia.org' &&
        existsSync('public/art/' + id + '.webp'),
    )
  assert.ok(JSON.parse(gunzipSync(readFileSync('public/addresses.bin'))).length > 1000)
})
test('Classic bookmarks keep their landmark, order and stable IDs', () => {
  assert.deepEqual(Object.keys(classic), guide)
  const book = migrate([...guide, 'colombo', 'invalid'])
  assert.deepEqual(book, Object.values(classic))
  assert.equal(get(book[0]).name, 'Lotus Tower')
  assert.deepEqual(migrate(book), book)
  assert.deepEqual(migrate({}), [])
})
test('Multilingual aliases, distinct towns and real Pettah streets', () => {
  for (const q of ['Colombo', 'Kolamba', 'කොළඹ', 'கொழும்பு', 'matale', 'matara'])
    assert.equal(find(q, true)[0].id, q.startsWith('m') ? q : 'colombo')
  for (const q of ['Petta street', 'Pettah', 'Pita Kotuwa', 'පිටකොටුව']) {
    assert.ok(isPettah(q))
    assert.equal(find(q)[0].id, 'pettah')
  }
  assert.equal(
    sights.find((p) => p.name === 'Petta Street'),
    undefined,
  )
  for (const id of ['first', 'second', 'main', 'keyzer']) assert.ok(get(id).shape[0].length >= 2)
})
test('Graph has travel geometry, an identifiable edition and a time and distance at each vertex', () => {
  assert.ok(road.n > 900000 && road.count > 1000000)
  assert.equal(rt.date, '2026-12-23')
  assert.equal(rt.legs.length, 1)
  assert.equal(rt.mode, 'car')
  assert.ok(sc.meters > 170000 && sc.meters < 300000 && rt.legs[0].points.length > 1500)
  for (const l of rt.legs) {
    assert.deepEqual(l.points[0], [l.a.x, l.a.y, 0, 0])
    assert.deepEqual(l.points.at(-1), [l.b.x, l.b.y, l.meters, l.seconds])
    assert.ok(l.points.every((p, i, ps) => !i || (p[3] >= ps[i - 1][3] && p[2] >= ps[i - 1][2])))
  }
  assert.equal(sc.elapsed, sc.travel)
  assert.equal(sc.end, sc.start + sc.travel)
  assert.equal(clock(sc.end), '12:36')
  assert.equal(duration(sc.elapsed), '4 h 36 min')
})
test('Four separate routes, reverse, toll avoidance, local route, park gate and via Ella', () => {
  const lengths = new Set([Math.round(sc.meters)])
  for (const ids of [
    ['matale', 'nuwaraeliya'],
    ['kandy', 'galle'],
    ['jaffna', 'trincomalee'],
    ['nuwaraeliya', 'matara'],
    ['khan', 'green'],
    ['galle', 'yala'],
    ['matara', 'ella', 'nuwaraeliya'],
  ]) {
    const t = trip(ids),
      r = run(t),
      s = schedule(t, r)
    assert.equal(r.legs.length, ids.length - 1)
    assert.ok(s.meters > 1000 && s.travel > 0)
    lengths.add(Math.round(s.meters))
    if (ids.at(-1) === 'yala') assert.ok(r.legs.at(-1).b.gap < 60)
    if (ids[1] === 'ella') {
      const candidates = suggestions(t, r)
      assert.ok(candidates.find((p) => p.id === 'ravana'))
      const nine = candidates.find((p) => p.id === 'nine')
      assert.ok(nine && nine.gap > 125)
      assert.equal(
        offers(candidates, t, s, s.travel).fit.some((q) => q.id === 'nine'),
        false,
      )
    }
  }
  assert.equal(lengths.size, 8)
  assert.ok(!run({ ...main, avoid: true }).legs.some((l) => l.toll))
})
test('Identical endpoints, islands and an offshore pin fail explicitly', () => {
  for (const id of ['matara', 'delft', point(8189000, 872000).id])
    assert.throws(() => run(trip(['matara', id])), /different|mainland/)
  assert.equal(get('@1000000,800000'), undefined)
  assert.equal(get('~7984555,693330:Main Street').name, 'Main Street')
})
test('All three heritage walks use a pedestrian network, with editable stops', () => {
  for (const walk of routes) {
    const t = trip(walk.ids, true),
      r = run(t),
      s = schedule(t, r)
    assert.equal(r.mode, 'foot')
    assert.equal(s.access, 0)
    assert.ok(s.travel > 0 && s.meters > 700 && s.meters < 5000)
    if (walk.ids[0] === 'khan') assert.ok(s.elapsed <= 3600)
    const cut = { ...t, stops: t.stops.slice(1) }
    assert.ok(schedule(cut, run(cut)).elapsed < s.elapsed)
  }
})
test('Budget includes vehicle detour, both walking directions and visit only once', () => {
  const added = timeAdded(12 * 60, 8, 25)
  assert.equal(added, 2700)
  assert.ok(fits(added, 45 * 60))
  assert.ok(!fits(added, 30 * 60))
  assert.ok(!fits(added + 0.1, 45 * 60))
  const ranked = offers(list, { ...main, interest: 'Nature' }, sc, sc.travel)
  const next = ranked.fit.find((q) => q.id === 'ravana')
  assert.ok(next)
  const stop = visit(next.id, 1, { access: next.access })
  const t = { ...main, stops: [stop] },
    r = run(t),
    s = schedule(t, r)
  close(s.elapsed - sc.elapsed, next.total, 1)
  const rest = offers(suggestions(t, r), t, s, sc.travel)
  close(rest.remaining, 2700 - (s.elapsed - sc.elapsed))
  assert.ok(rest.fit.every((p, i, z) => p.total <= rest.remaining && (!i || z[i - 1].along <= p.along)))
  assert.equal(
    offers(list, { ...main, by: '12:00' }, schedule({ ...main, by: '12:00' }, rt), sc.travel).fit.length,
    0,
  )
})
test('A combined route is recomputed and the preview holds position through the stop', () => {
  const t = trip(['matara', 'ravana', 'w496718068', 'nuwaraeliya']),
    r = run(t),
    s = schedule(t, r)
  assert.equal(s.visits.length, 2)
  assert.equal(
    s.travel,
    r.legs.reduce((v, l) => v + l.seconds, 0),
  )
  const e = s.events[1],
    a = moment(s, (e.start + 1) / s.elapsed),
    b = moment(s, (e.end - 1) / s.elapsed)
  assert.equal(a.x, b.x)
  assert.equal(a.y, b.y)
  assert.equal(a.left, b.left)
  assert.notEqual(a.clock, b.clock)
  assert.equal(moment(s, 1).left, 0)
  const mid = moment(sc, 0.1),
    resumed = moment(s, resumeProgress(s, mid))
  assert.ok(travel(mid, resumed) < 240)
})
test('Schedules respect the civil day, overnight periods, deadline and departure edits', () => {
  const t = { ...main, time: '23:49' },
    s = schedule(t, rt)
  assert.match(clock(s.end), /\+1d$/)
  assert.equal(s.end - sc.end, 15 * 3600 + 49 * 60)
  const overnight = {
    ...main,
    days: 2,
    stops: [visit('nuwaraeliya', 2, { dwell: 0, access: 0 }), visit('lake', 2)],
  }
  const morning = schedule(overnight, run(overnight))
  assert.equal(clock(morning.visits[0].at), '08:00 +1d')
  assert.ok(morning.overnight > 0)
  const date = '2026-12-25'
  assert.equal(windowStatus('Mo-Su 09:00-17:00', date, 16 * 3600, 3601), 'outside')
  assert.equal(windowStatus('Mo-Su 09:00-17:00', date, 10 * 3600, 3600), 'within')
  assert.equal(windowStatus('Mo-Th 10:00-14:00', date, 11 * 3600, 200), 'outside')
  assert.equal(windowStatus('sunrise-sunset', date, 12, 0), 'unknown')
  assert.ok(sunset(date, get('green')) > 17 * 3600 && sunset(date, get('green')) < 19 * 3600)
})
test('Private pins stay out of sharing and invalid imports leave the original untouched', () => {
  const t = {
    ...main,
    from: point(8054837, 594759).id,
    note: 'private note',
    stops: [visit('green'), visit('green')],
  }
  const file = JSON.stringify({ version: 2, trip: t }),
    copy = importTrip(file)
  assert.notEqual(copy.uid, t.uid)
  assert.deepEqual(copy.stops, t.stops)
  assert.doesNotMatch(textPlan(t, null, false), /80\.54837|private note/)
  assert.match(textPlan(t, null, true), /private note/)
  for (const payload of [
    '{}',
    'broken',
    file.replace('"version":2', '"version":1'),
    file.replace('"green"', '"unknown"'),
  ])
    assert.throws(() => importTrip(payload))
  for (const invalid of [
    { stops: [t.stops[0], t.stops[0]] },
    { time: '54:39' },
    { date: '2026-02-31' },
    { days: 45 },
    { walkLimit: -2 },
  ])
    assert.throws(() => validate({ ...t, ...invalid }))
  assert.equal(JSON.stringify({ version: 2, trip: t }), file)
})
// A small two-bank fixture checks behaviour independently of the national data release.
function fixture() {
  const verts = [
    [8000000, 700000],
    [8000005, 700000],
    [8000000, 700500],
    [8000005, 700500],
    [8000000, 699900],
  ]
  const edges = [
    [0, 2, 3],
    [2, 3, 3],
    [3, 1, 3],
    [0, 4, 1],
    [4, 2, 1],
  ]
  const header = Buffer.from(
    JSON.stringify({
      n: verts.length,
      count: edges.length,
      size: edges.length * 2,
      date: 'fixture',
      bans: [],
    }),
  )
  const bytes = []
  function delta(z) {
    let n = z < 0 ? -z * 2 - 1 : z * 2
    while (n >= 128) {
      bytes.push((n & 127) | 128)
      n >>>= 7
    }
    bytes.push(n)
  }
  let v = 0,
    x = 0,
    y = 0
  for (const [a, b, dir] of edges) {
    delta(a - v)
    delta(b - a)
    v = b
    bytes.push(16 + dir + 4, 30, 2)
    for (const i of [a, b]) {
      delta(verts[i][0] - x)
      delta(verts[i][1] - y)
      ;[x, y] = verts[i]
    }
  }
  const blob = Buffer.concat([Buffer.alloc(4), header, Buffer.from(bytes)])
  blob.writeUInt32LE(header.length)
  return {
    g: network(blob.buffer.slice(blob.byteOffset, blob.byteOffset + blob.byteLength)),
    p: verts.map(([x, y]) => ({ x, y })),
  }
}
test('A river barrier forces a real crossing and one-way driving differs from walking', () => {
  const { g, p } = fixture(),
    leg = (a, b, walk = false) => g.route({ stops: [p[a], p[b]], walk }).legs[0]
  assert.ok(travel(p[0], p[1]) < 6 && leg(0, 1).meters > 1000)
  assert.ok(leg(0, 4).meters < 120 && leg(4, 0).meters > 1000 && leg(4, 0, true).meters < 120)
  assert.ok(
    g.suggest({ route: { legs: [leg(0, 4)] }, pool: [{ ...p[1], leg: 0, id: 'bank' }] })[0].extra > 200,
  )
})

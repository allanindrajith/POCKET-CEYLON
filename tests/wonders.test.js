import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { scenes, filterList, filters, tourStops, viewNames, byId } from '../src/wonders/catalog.js'
import { get } from '../src/atlas/catalog.js'
import { species } from '../src/wonders/animals.js'
import { landIds } from '../src/wonders/land.js'
import { camera, aim } from '../src/wonders/create.js'
import { falls } from '../src/wonders/highlands.js'
import manifest from '../src/wonders/manifest.json' with { type: 'json' }
import credits from '../reports/wonders-credits.json' with { type: 'json' }
const match = (opts, saved = []) => filterList({ ...filters, ...opts }, saved).map((o) => o.id)
test('The model registry and the field guide have the same 48 places and 12 species', () => {
  const ids = scenes.map((x) => x.id)
  assert.equal(ids.length, 60)
  assert.equal(new Set(ids).size, 60)
  assert.deepEqual(new Set(ids), new Set(['sri-pada', ...landIds, ...species, ...Object.keys(falls)]))
  assert.equal(species.length, 12)
  assert.equal(scenes.filter((x) => x.animal).length, 12)
  assert.equal(scenes.filter((x) => !x.animal && x.ref !== '-').length, 47)
  assert.deepEqual(
    Array.from({ length: 13 }, (_, i) => scenes.filter((p) => p.g === i + 1).length),
    [1, 8, 1, 8, 6, 3, 7, 5, 6, 4, 4, 4, 3],
  )
  assert.deepEqual(new Set(Object.keys(tourStops)), new Set(['sri-pada', ...match({ cats: [8] })]))
  for (const p of scenes) {
    assert.match(p.id, /^[a-z0-9]+(-[a-z0-9]+)*$/)
    assert.ok(p.animal ? !!p.home : !!p.district)
    if (!p.animal && p.ref !== '-') assert.ok(get(p.ref))
    assert.ok(p.points.length >= 2 && p.points.every(Boolean))
    assert.ok(viewNames(p).length >= 3)
    for (const key of ['en', 'si', 'ta']) {
      assert.ok(p[key]?.trim())
      assert.ok(match({ q: p[key] }).includes(p.id), p.id + ' ' + key)
    }
    assert.match(p.si, /[\u0d80-\u0dff]/)
    assert.match(p.ta, /[\u0b80-\u0bff]/)
    assert.equal(new URL(p.source).protocol, 'https:')
    assert.doesNotMatch(p.source, /undefined|NaN/)
  }
})
test('Sri Pada search terms distinguish the sacred summit and Ella', () => {
  for (const q of ['Sri Padaya', 'Sri Paadaya', 'Samanala Kanda', "Adam's Peak", 'ශ්‍රී පාදය', 'සිරිපාදය'])
    assert.deepEqual(match({ q }), ['sri-pada'])
  assert.deepEqual(match({ q: 'Little Adam’s Peak' }), ['little-adams-peak'])
})
test('Filter union, intersection, moments, habitats, zoos, favourites and empty results', () => {
  assert.deepEqual(match({ cats: [2], district: ['Badulla'] }), [
    'bambarakanda',
    'diyaluma',
    'ravana',
    'dunhinda',
  ])
  assert.deepEqual(match({ cats: [7], district: ['Trincomalee'] }), ['nilaveli'])
  assert.deepEqual(match({ cats: [2, 7], district: ['Ratnapura', 'Trincomalee'] }), ['bopath', 'nilaveli'])
  assert.deepEqual(match({ cats: [3], setting: ['Wild habitat'] }), ['udawalawe', 'minneriya'])
  assert.deepEqual(match({ cats: [6] }), ['dehiwala', 'pinnawala', 'ridiyagama'])
  assert.deepEqual(match({ moments: [5] }), ['turtle', 'dolphin', 'blue-whale'])
  assert.deepEqual(match({ saved: true }, ['elephant']), ['elephant'])
  assert.deepEqual(match({ q: 'zzz-no-such-place' }), [])
  assert.equal(match({ cats: [4] }).length, 12)
  for (let i = 0; i < 6; i++) assert.ok(match({ moments: [i] }).length)
  assert.deepEqual(
    match({ duration: [30] }).every((k) => byId[k].time > 0 && byId[k].time <= 30),
    true,
  )
})
test('All 180 WebP views are distinct, local, nonempty and credited', () => {
  assert.equal(manifest.length, 180)
  assert.equal(credits.entries.length, 60)
  assert.deepEqual(
    new Set(manifest),
    new Set(
      readdirSync('public/wonders')
        .filter((x) => x.endsWith('.webp'))
        .map((x) => 'wonders/' + x),
    ),
  )
  const seen = new Set()
  for (const scene of credits.entries) {
    assert.equal(byId[scene.id].source, scene.source)
    assert.equal(scene.previews.length, 3)
    for (const { path, sha256 } of scene.previews) {
      const buf = readFileSync(path)
      assert.ok(buf.length > 1000)
      assert.equal(buf.subarray(8, 12).toString(), 'WEBP')
      assert.equal(createHash('sha256').update(buf).digest('hex'), sha256)
      seen.add(sha256)
    }
  }
  assert.equal(seen.size, 180)
})
test('Orbit limits and mobile framing keep the centre in front of the lens', () => {
  const cam = camera()
  for (const id of ['sri-pada', 'elephant', 'dunhinda', 'mirissa', 'blue-whale']) {
    for (const aspect of [0.52, 1.24, 2.3])
      for (let a = -Math.PI; a <= Math.PI; a += Math.PI / 8) {
        aim(cam, [0, 1, 0, 6, a, 0.16], aspect, {
          id,
          cascade: id === 'dunhinda' ? 5 : 0,
          frames: [[0, 1, 0, 6, 0, 0.16]],
        })
        assert.ok(cam.matrixWorld.elements.every(Number.isFinite))
        assert.ok(cam.position.distanceTo({ x: 0, y: 1, z: 0 }) >= 5.99)
        assert.ok(cam.near > 0 && cam.far > 100)
      }
  }
})

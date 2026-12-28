import { test } from 'node:test'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { get, districtOf, districts as national, sights, all } from '../src/atlas/catalog.js'
import picks from '../src/atlas/districtPicks.json' with { type: 'json' }
import { pickIds, districtIntro } from '../src/atlas/districts.js'
import { inCollection, spotlights, islandFinds, recent } from '../src/atlas/discovery.js'
import { islandSites, reliefSites } from '../src/atlas/zoom.js'
import { guide } from '../src/places.js'
import { districts, narration } from '../src/narration.js'
import { dragGesture, mapWheel } from '../src/world/input.js'
import { pdfFile } from '../src/atlas/pdfFile.js'
test('Four additional picks per district, separate from all three previous collections', () => {
  const prior = new Set([...spotlights, ...islandFinds, ...recent].map((p) => p.id))
  assert.equal(pickIds.size, 100)
  for (const d of national) {
    assert.equal(picks[d].length, 4)
    assert.ok(districtIntro[d])
    for (const id of picks[d]) {
      const p = get(id)
      assert.ok(p.kind && p.road && inCollection(p, 'District picks'))
      assert.equal(districtOf(p), d)
      assert.ok(!prior.has(id))
    }
  }
})
test('All island chapters have local audio, captions and district names', () => {
  assert.equal(guide.length, 9)
  for (const id of guide) {
    assert.ok(statSync('public/audio/' + id + '.mp3').size > 50000)
    assert.ok(narration[id].length > 80 && districts[id])
  }
})
test('Discovery layer uses the full catalogue but excludes the route markers', () => {
  const model = {
    project: (x, y) => [(x - 8070000) / 37000, (y - 780000) / 37000, 0.4],
    sites: [{ id: 'star' }, { id: 'jaffna' }],
  }
  const extra = reliefSites(model)
  assert.equal(extra.length, sights.length + all.length - 2)
  assert.ok(extra.some((o) => o.p.id === 'lion'))
  assert.ok(!extra.some((o) => o.p.id === 'star' || o.p.id === 'jaffna'))
  assert.ok(islandSites().length > 2500)
  assert.ok(islandSites().every((s) => s.base.every(Number.isFinite)))
})
test('Model gestures default to rotation and keep right, middle and Shift for panning', () => {
  for (const button of [0, 1, 2]) {
    assert.equal(dragGesture('model', button, false, false), button ? 'pan' : 'orbit')
    assert.equal(dragGesture('model', button, true, false), 'pan')
  }
  assert.ok(mapWheel('model', -120, 0, 720) > 1)
})
test('PDF offset table addresses binary streams correctly and names are encoded', async () => {
  const image = Uint8Array.of(255, 216, 0, 9, 250, 255, 217)
  const sample = {
    w: 1,
    h: 1,
    image,
    links: [{ url: 'https://www.openstreetmap.org/', x: 5, y: 10, w: 40, h: 12 }],
    lines: [],
  }
  const out = pdfFile([sample, sample], 'මාතර (test)')
  const txt = Buffer.from(await out.arrayBuffer()).toString('latin1')
  const pos = Number(txt.match(/startxref\s+(\d+)/)[1])
  assert.equal(txt.slice(pos, pos + 4), 'xref')
  assert.equal(out.type, 'application/pdf')
  for (const [i, line] of txt.slice(pos).split('\n').slice(3, 13).entries()) {
    assert.ok(txt.slice(Number(line.slice(0, 10))).startsWith(i + 1 + ' 0 obj'))
  }
  assert.equal(txt.match(/\/Subtype \/Link/g).length, 2)
})

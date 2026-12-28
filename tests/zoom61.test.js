import test from 'node:test'
import assert from 'node:assert/strict'
import { get, near, travel, districtOf, sights } from '../src/atlas/catalog.js'
import { detailScale, projectSights, distribute, reliefSites } from '../src/atlas/zoom.js'
import { rememberFrame, restoreFrame } from '../src/atlas/routeCamera.js'
import { viewOf } from '../src/world/render.js'
import { bindMapInput } from '../src/world/input.js'
import { pdfFile } from '../src/atlas/pdfFile.js'

test('Zoom offers attractions from multiple districts, including sights behind other labels', () => {
  const model = {
    sites: [{ id: 'matara' }, { id: 'jaffna' }],
    project: (x, y) => [(x - 8070000) / 37000, (y - 780000) / 37000, 0],
  }
  const sites = reliefSites(model)
  const viewport = { at: (x, y) => [310 + 50 * x, 345 + 50 * y] }
  assert.deepEqual(projectSights(viewport, 1, 620, 690, sites), [])
  const records = projectSights(viewport, detailScale, 620, 690, sites, 'ravana')
  assert.equal(records[0].p.id, 'ravana')
  assert.equal(records.filter((s) => s.p.kind).length, sights.length)
  const ranked = distribute(records, 620, 690)
  assert.equal(new Set(ranked.map((s) => s.p.id)).size, records.length)
  assert.ok(
    new Set(
      ranked
        .slice(0, 9)
        .filter((s) => s.p.kind)
        .map((s) => districtOf(s.p)),
    ).size >= 3,
  )
  assert.ok(ranked.slice(0, 9).some((s) => s.p.d))
  const small = projectSights({ at: (x, y) => [50 + 600 * x, 30 + 600 * y] }, 8, 100, 160, sites)
  assert.ok(
    small.length < records.length && small.every((q) => q.x >= 0 && q.x <= 100 && q.y >= 0 && q.y <= 160),
  )
})
test('The Bentota model lists its real neighbours in increasing straight-line distance', () => {
  const place = get('bentota-beach')
  const local = near(place, Infinity)
  assert.ok(local.length > 25 && new Set(local.map((p) => p.area)).size > 1)
  assert.ok(
    local.every(
      (p, i) =>
        p !== place && travel(place, p) < 15000 && (!i || travel(place, p) >= travel(place, local[i - 1])),
    ),
  )
})
test('A new terrain origin, framing and scale preserve the area under the viewport centre', () => {
  const before = { origin: [8034654, 787321], unit: 34000 }
  const next = { origin: [8048888, 742202], unit: 29000 }
  const box = { scale: 56, layerX: 804, layerY: 379, ox: 0.26, oy: -0.49, yaw: 0.09, pitch: 0.91 }
  for (const yaw of [-1.2, 0, 1.58, 2.83]) {
    const V = viewOf({ k: 271, cx: 792, cy: 269, x: 0, y: 0, z: 0, yaw, pitch: 0.72 })
    const f = rememberFrame(V, before, 1200, 700)
    const cam = restoreFrame(f, next, box, 1200, 700)
    const k = cam.zoom * box.scale
    const r = viewOf({
      k,
      cx: box.layerX + k * box.ox + 1200 * cam.dx,
      cy: box.layerY + k * box.oy + 700 * cam.dy,
      x: 0,
      y: 0,
      z: 0,
      yaw: box.yaw + cam.spin,
      pitch: box.pitch + cam.tilt,
    })
    const after = rememberFrame(r, next, 1200, 700)
    for (const key of Object.keys(f)) assert.ok(Math.abs(f[key] - after[key]) < 1e-7)
  }
})
test('Mouse release outside the map and an interrupted drag leave rotation available', () => {
  class EventSurface extends EventTarget {
    dataset = {}
    focus() {}
    contains(el) {
      return this === el
    }
    setPointerCapture() {
      throw new Error('Pointer capture unavailable')
    }
    send(type, x) {
      this.dispatchEvent(
        Object.assign(new Event(type), {
          button: 0,
          buttons: 1,
          pointerId: 77,
          pointerType: 'mouse',
          clientX: x,
          clientY: 12,
        }),
      )
    }
  }
  const win = new EventSurface(),
    doc = new EventSurface(),
    canvas = new EventSurface()
  doc.defaultView = win
  canvas.ownerDocument = doc
  let yaw = 0
  const cleanup = bindMapInput(canvas, {
    controls: 'model',
    pan: () => assert.fail('unexpected pan'),
    orbit: (dx) => {
      yaw += dx
    },
    zoom() {},
  })
  canvas.send('pointerdown', 5)
  doc.send('pointermove', 31)
  assert.equal(canvas.dataset.gesture, 'orbit')
  doc.send('pointerup', 31)
  assert.equal(canvas.dataset.gesture, undefined)
  canvas.send('pointerdown', 5)
  canvas.send('pointermove', 35)
  canvas.send('pointerdown', 55)
  canvas.send('pointermove', 63)
  canvas.send('pointerup', 63)
  assert.equal(yaw, 64)
  assert.equal(canvas.dataset.gesture, undefined)
  cleanup()
})
test('PDF bookmarks and index links point to individual visits, including a repeated stop', async () => {
  const items = [
    { page: 0, top: 0, title: 'Overview' },
    { page: 1, top: 102, title: '1 · Matara' },
    { page: 1, top: 409, title: '2 · Matara' },
  ]
  const page = { image: Uint8Array.of(255, 216, 255, 217), w: 1, h: 1, lines: [], links: [] }
  const links = items.slice(1).map((target, i) => ({ target, x: 30, y: 50 + 24 * i, w: 200, h: 24 }))
  const pdf = pdfFile([{ ...page, links }, page], 'Visitor guide', items)
  const data = Buffer.from(await pdf.arrayBuffer()).toString('latin1')
  assert.ok(data.includes('/Outlines 11 0 R'))
  assert.equal(data.match(/\/Dest \[8 0 R \/XYZ 0 739.89 0\]/g).length, 2)
  assert.equal(data.match(/\/Dest \[8 0 R \/XYZ 0 432.89 0\]/g).length, 2)
  assert.throws(() => pdfFile([page], 'guide', items))
})

// Share pointer capture and cancel handling. Only Plan a route uses pan-first controls.
export function dragGesture(controls, button, shift, panFirst) {
  if (button === 1) return 'pan'
  if (button === 2) return controls === 'planner' ? 'orbit' : 'pan'
  return shift || panFirst ? 'pan' : 'orbit'
}
const wheelSettings = {
  island: [170, 0.00164],
  miniature: [120, 0.002],
  relief: [110, 0.002],
  road: [160, 0.003],
}
export function mapWheel(controls, delta, mode, height) {
  if (controls === 'planner' || controls === 'model') return wheelFactor(delta, mode, height)
  const [limit, speed] = wheelSettings[controls]
  const px = delta * (controls === 'island' && mode ? 16 : 1)
  return Math.exp(-Math.max(-limit, Math.min(limit, px)) * speed)
}
// All distances are CSS pixels. Pointer capture keeps a drag alive beyond the canvas.
export function wheelFactor(delta, mode = 0, height = 720) {
  const px = delta * (mode === 1 ? 16 : mode === 2 ? height : 1)
  return Math.exp(-Math.max(-210, Math.min(210, px)) * 0.00235)
}
export function anchoredOffset(oldOffset, mouse, centre, ratio) {
  return oldOffset * ratio + (mouse - centre) * (1 - ratio)
}
export function bindMapInput(surface, ops) {
  const controls = ops.controls || 'planner'
  const centred = controls === 'miniature' || controls === 'relief'
  const parent = ops.parent || surface,
    doc = surface.ownerDocument
  const touches = new Map(),
    listeners = []
  let origin = null,
    active = null,
    blockClick = false,
    pinching = false,
    recent = null
  function on(el, name, callback) {
    el.addEventListener(name, callback, { capture: true, passive: false })
    listeners.push(() => el.removeEventListener(name, callback, true))
  }
  function isInside(e) {
    return e.target === surface || surface.contains(e.target) || !!(ops.pin && e.target.closest?.(ops.pin))
  }
  function relative(x, y) {
    const r = surface.getBoundingClientRect()
    return [x - r.left, y - r.top]
  }
  function mark(kind) {
    active = kind
    if (kind) surface.dataset.gesture = kind
    else delete surface.dataset.gesture
  }
  function down(e) {
    if (!isInside(e) || e.button > 2) return
    // After an interrupted OS drag the mouse can reuse its pointer ID without
    // sending a final up. Treat its next press as a new gesture, never a pinch.
    if (touches.has(e.pointerId) || (e.pointerType === 'mouse' && touches.size)) clear()
    if (touches.size >= 2) return
    const entered = touches.size > 0
    const pin = ops.pin && e.target.closest?.(ops.pin)
    const target = pin || surface
    if (!entered) {
      origin = { x: e.clientX, y: e.clientY, pin, button: e.button, shift: e.shiftKey }
      pinching = false
      blockClick = false
    } else {
      pinching = true
      origin = null
      blockClick = true
    }
    touches.set(e.pointerId, [e.clientX, e.clientY, target])
    try {
      target.setPointerCapture(e.pointerId)
    } catch {}
    if (e.button !== 0) e.preventDefault()
    if (!pin) surface.focus({ preventScroll: true })
    if (entered) mark('pinch')
    ops.start?.()
  }
  function move(e) {
    const last = touches.get(e.pointerId)
    if (!last) return
    const x = e.clientX,
      y = e.clientY
    if (!e.buttons && e.pointerType === 'mouse' && e.type === 'pointermove') {
      release(e, true)
      return
    }
    if (origin && !active) {
      const threshold = e.pointerType === 'touch' ? 7 : !origin.pin && controls === 'model' ? 2 : 4
      if (Math.hypot(x - origin.x, y - origin.y) < threshold) return
      // A rotating scene can hide, recycle or move the marker under the mouse.
      // Keep normal clicks on the marker, but hand a drag to the stable canvas.
      if (last[2] !== surface) {
        try {
          surface.setPointerCapture(e.pointerId)
          last[2] = surface
        } catch {}
      }
      mark(
        ops.orbit
          ? dragGesture(controls, origin.button, origin.shift || e.shiftKey, ops.panFirst?.())
          : 'pan',
      )
      blockClick = true
    }
    const [px, py] = last,
      dx = x - px,
      dy = y - py
    if (touches.size === 2) {
      const [other] = [...touches.values()].filter((row) => row !== last)
      const len = Math.hypot(px - other[0], py - other[1])
      const next = Math.hypot(x - other[0], y - other[1])
      const mid = relative((px + other[0]) / 2, (py + other[1]) / 2)
      if (len > 5 && next > 5) ops.zoom(next / len, ...mid)
      if (!centred) ops.pan(dx * 0.5, dy * 0.5)
    } else if (active === 'orbit') ops.orbit(dx, dy)
    else ops.pan(dx, dy)
    last[0] = x
    last[1] = y
    if (e.cancelable) e.preventDefault()
  }
  function release(e, cancel = false) {
    const last = touches.get(e.pointerId)
    if (!last) return
    if (!cancel && (last[0] !== e.clientX || last[1] !== e.clientY)) move(e)
    touches.delete(e.pointerId)
    const tap = !cancel && !pinching && !active && origin?.button === 0 && !origin.pin
    if (cancel) blockClick = true
    try {
      if (last[2].hasPointerCapture(e.pointerId)) last[2].releasePointerCapture(e.pointerId)
    } catch {}
    if (touches.size) {
      mark(ops.orbit && !ops.panFirst?.() ? 'orbit' : 'pan')
      return
    }
    mark(null)
    origin = null
    ops.end?.(cancel)
    if (tap) {
      const [x, y] = relative(e.clientX, e.clientY)
      const now = performance.now()
      const twice = recent && now - recent.time < 330 && Math.hypot(x - recent.x, y - recent.y) < 23
      const picked = ops.tap?.(x, y) === true
      if (controls === 'planner' && !picked && twice) ops.zoom(1.65, x, y)
      recent = picked || twice ? null : { x, y, time: now }
    } else recent = null
  }
  function clear() {
    const pressed = [...touches]
    touches.clear()
    for (const [id, row] of pressed)
      try {
        row[2].releasePointerCapture(id)
      } catch {}
    if (pressed.length) {
      ops.end?.(true)
      blockClick = true
    }
    origin = null
    pinching = false
    recent = null
    mark(null)
  }
  on(parent, 'pointerdown', down)
  // Track only IDs that started on this surface. Document listeners also
  // handle a release over the sidebar when native capture is unavailable.
  for (const [event, handle] of [
    ['pointermove', move],
    ['pointerup', (e) => release(e)],
    ['pointercancel', (e) => release(e, true)],
  ]) {
    on(parent, event, handle)
    on(doc, event, (e) => {
      if (touches.has(e.pointerId) && !parent.contains(e.target)) handle(e)
    })
  }
  on(parent, 'lostpointercapture', (e) => {
    if (touches.get(e.pointerId)?.[2] === e.target) release(e, true)
  })
  on(parent, 'contextmenu', (e) => {
    if (isInside(e)) e.preventDefault()
  })
  on(parent, 'dragstart', (e) => {
    if (isInside(e)) e.preventDefault()
  })
  on(parent, 'click', (e) => {
    if (blockClick && e.detail && isInside(e)) {
      e.preventDefault()
      e.stopImmediatePropagation()
      blockClick = false
    }
  })
  on(parent, 'wheel', (e) => {
    if (!isInside(e)) return
    e.preventDefault()
    if (controls === 'planner' && e.deltaX && Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.3 && !e.ctrlKey)
      ops.pan(-e.deltaX, -e.deltaY)
    else
      ops.zoom(
        mapWheel(controls, e.deltaY, e.deltaMode, surface.clientHeight),
        ...relative(e.clientX, e.clientY),
      )
  })
  // Capture-phase blur also fires when focus moves from the canvas to a label.
  // Only leaving the window should cancel the pointer stream.
  on(doc.defaultView, 'blur', (e) => {
    if (e.target === doc.defaultView) clear()
  })
  on(doc, 'visibilitychange', () => {
    if (doc.hidden) clear()
  })
  return () => {
    clear()
    for (const off of listeners) off()
  }
}

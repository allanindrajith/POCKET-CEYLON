import { T, vec, clamp, mix, smooth, sin, cos } from './studio.js'
import { create, renderer, camera, aim } from './create.js'
export function mount(node, entry, input, notify) {
  const canvas = document.createElement('canvas')
  canvas.tabIndex = 0
  canvas.setAttribute('role', 'application')
  canvas.setAttribute('aria-label', entry.en + ' · 3D')
  const cam = camera()
  let gl,
    world,
    dead = false,
    visible = true,
    raf = 0,
    prev = 0,
    modified = true,
    w = 0,
    h = 0,
    stamp = 0
  const listen = new AbortController(),
    on = (el, k, f) => el.addEventListener(k, f, { signal: listen.signal, passive: false })
  try {
    gl = renderer(canvas, input.current.low, true)
    const ctx = gl.getContext(),
      ext = ctx.getExtension('WEBGL_debug_renderer_info')
    const cpu = Boolean(ext && /swiftshader|llvmpipe/i.test(ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL)))
    const eco =
      input.current.low ||
      cpu ||
      (matchMedia('(pointer:coarse)').matches && (navigator.deviceMemory || 4) <= 4)
    if (eco) gl.shadowMap.enabled = false
    world = create(entry.id, eco)
    canvas.dataset.mode = cpu ? 'software' : eco ? 'eco' : 'webgl'
  } catch (e) {
    gl?.dispose()
    gl?.forceContextLoss()
    throw e
  }
  const original = world.frames[0]
  const soft = canvas.dataset.mode === 'software'
  let quality = soft ? 0.67 : input.current.low ? 0.92 : Math.min(1.68, Math.max(1.25, devicePixelRatio || 1))
  let approach = null,
    seconds = 1.36,
    camFrame = [...original],
    goal = [...original],
    flight = false,
    scrub = null,
    stop = false
  let frames = 0,
    windowStart = 0,
    lastReport = 0,
    painted = false,
    score = 0,
    lastSky = null
  // Reuse static terrain shadows. Moving wildlife continues to cast a fresh shadow each frame.
  const dynamicShadow = entry.animal || ['udawalawe', 'minneriya', 'nine-arch'].includes(entry.id)
  gl.shadowMap.autoUpdate = dynamicShadow
  const fingers = new Map(),
    marks = [...node.parentElement.querySelectorAll('.cw-pin')]
  node.appendChild(canvas)
  function redraw() {
    modified = true
    request()
  }
  function request() {
    if (input.current.covered) {
      clear()
      prev = 0
      return
    }
    if (!dead && !stop && !raf && visible && !document.hidden) raf = requestAnimationFrame(draw)
  }
  function fail(e) {
    if (!dead) {
      stop = true
      notify.error(e)
    }
  }
  function draw(ms) {
    raf = 0
    const st = input.current
    if (dead || stop || !visible || document.hidden || st.covered) {
      prev = 0
      return
    }
    const dtWall = prev ? Math.max(0, (ms - prev) / 1000) : 0,
      dt = Math.min(0.092, dtWall)
    prev = ms
    let moving = !st.paused
    if (moving) seconds += dt
    else windowStart = 0
    if (moving && !windowStart) {
      windowStart = ms
      lastReport = frames
    }
    if (scrub !== null) {
      if (st.touring) scrub = clamp(scrub + Math.min(0.75, dtWall) / 25)
      const f = scrub
      if (world.guide) {
        const v = world.guide(f)
        if (approach && st.motion && f < 0.077)
          camFrame = goal = v.map((n, i) => mix(approach[i], n, smooth(f / 0.077)))
        else {
          camFrame = goal = v
          approach = null
        }
      }
      if (entry.g === 1 && st.touring) st.sky = mix(0.065, 0.87, smooth(f))
      if (st.touring && (ms - stamp > 80 || f >= 1)) {
        stamp = ms
        notify.progress(f, entry.g === 1 ? st.sky : null, f >= 1)
      }
      if (f >= 1) {
        scrub = null
        st.touring = false
      }
    } else if (flight) {
      const damp = st.motion ? 1 - Math.exp(-Math.max(dt, 0.005) * 10) : 1
      camFrame = camFrame.map((x, i) => mix(x, goal[i], damp))
      if (camFrame.every((x, i) => Math.abs(x - goal[i]) < 0.0007)) {
        camFrame = goal.slice()
        flight = false
        modified = true
      }
    }
    const W = node.clientWidth,
      H = node.clientHeight
    if (W < 4 || H < 4) return
    const still = st.paused && !st.touring && !flight && !fingers.size
    const ratio = Math.min(
      still ? (soft ? 1 : st.low ? 1.08 : Math.max(quality, 1.5)) : soft && st.low ? 0.39 : quality,
      Math.sqrt((soft ? (still ? 865000 : 192000) : st.low ? 510000 : 1920000) / (W * H)),
    )
    if (w !== Math.round(W * ratio) || h !== Math.round(H * ratio)) {
      w = Math.round(W * ratio)
      h = Math.round(H * ratio)
      gl.setSize(w, h, false)
      modified = true
    }
    if (moving || modified || flight || scrub !== null || !painted) {
      try {
        aim(cam, camFrame, W / H, world)
        world.update(seconds, st)
        if (st.sky !== lastSky) {
          lastSky = st.sky
          gl.shadowMap.needsUpdate = true
        }
        gl.render(world.scene, cam)
        canvas.dataset.orbit = camFrame
          .slice(3)
          .map((f) => f.toFixed(3))
          .join(',')
        canvas.dataset.frame = String(++frames)
        if (st.info) {
          const used = []
          for (let j = 0; j < marks.length; j++) {
            const p = vec(...world.marks[j]).project(cam),
              el = marks[j]
            let x = (p.x + 1) * 0.5 * W,
              y = (1 - p.y) * 0.5 * H
            el.hidden =
              p.z > 1 ||
              x < 26 ||
              y < 56 ||
              x > W - 60 ||
              y > H - 60 ||
              used.some(([a, b]) => Math.hypot(a - x, b - y) < 47)
            if (!el.hidden) {
              used.push([x, y])
              el.style.transform = 'translate(' + Math.round(x - 22) + 'px,' + Math.round(y - 22) + 'px)'
            }
          }
        }
        if (!painted) {
          notify.ready(canvas.dataset.mode)
          painted = true
          windowStart = ms
          lastReport = frames
        }
        if (moving && ms - windowStart > 1800) {
          score = ((frames - lastReport) * 1000) / (ms - windowStart)
          canvas.dataset.fps = score.toFixed(1)
          if (score < 27) quality = Math.max(soft ? 0.5 : 0.85, quality * 0.82)
          if (score > 53 && !st.low && !soft)
            quality = Math.min(quality * 1.04, Math.max(1.32, devicePixelRatio), 1.68)
          windowStart = ms
          lastReport = frames
        }
      } catch (e) {
        fail(e)
        return
      }
    }
    modified = false
    if (moving || flight || st.touring) request()
  }
  function interrupt() {
    if (scrub !== null || input.current.touring) {
      scrub = null
      input.current.touring = false
      notify.interrupted()
    }
    flight = false
    goal = camFrame.slice()
  }
  const ctrl = {
    redraw,
    preset(i) {
      interrupt()
      goal = (world.frames[i] || original).slice()
      if (entry.g === 8 && i === 1) goal = world.guide(0.15)
      flight = true
      redraw()
    },
    seek(f) {
      approach = f === 0 ? camFrame.slice() : null
      flight = false
      scrub = clamp(f)
      redraw()
    },
    leave() {
      interrupt()
      redraw()
    },
    zoom(f, x = 0, y = 0) {
      interrupt()
      let d = camFrame[3]
      const near =
        entry.g === 3
          ? camFrame[1] < 0.96
            ? 1.5
            : 3.48
          : entry.g === 2
            ? 2.32
            : entry.animal
              ? original[3] * 0.44
              : 0.82
      camFrame[3] = clamp(d * f, near, original[3] * (entry.animal || entry.g === 2 ? 1.74 : 2.95))
      panWorld(-x * (1 - camFrame[3] / d), -y * (1 - camFrame[3] / d), d)
      redraw()
    },
    postcard(portrait) {
      const W = portrait ? 1080 : 1728,
        H = portrait ? 1440 : 1080
      try {
        gl.setSize(W, H, false)
        aim(cam, camFrame, W / H, world)
        world.update(seconds, input.current)
        gl.render(world.scene, cam)
        const out = document.createElement('canvas')
        out.width = W
        out.height = H
        const c = out.getContext('2d')
        c.drawImage(canvas, 0, 0)
        const shade = c.createLinearGradient(0, H - 265, 0, H)
        shade.addColorStop(0, '#00191a00')
        shade.addColorStop(1, '#002924ec')
        c.fillStyle = shade
        c.fillRect(0, H - 265, W, 265)
        c.fillStyle = '#ffcf7e'
        c.font = '700 23px DM, sans-serif'
        c.fillText('POCKET CEYLON    /    SRI LANKA', 54, H - 132)
        c.fillStyle = '#fffaf1'
        c.font = '500 67px Book, Georgia'
        c.fillText(entry.en, 50, H - 54, W - 106)
        c.font = '17px DM, sans-serif'
        c.textAlign = 'right'
        c.fillText('3D illustration  ·  Ceylon Wonders', W - 48, H - 22)
        out.toBlob(
          (blob) => {
            if (!blob || dead) return
            let href = URL.createObjectURL(blob),
              a = document.createElement('a')
            a.href = href
            a.download = 'Ceylon-' + entry.id + '-' + (portrait ? 'portrait' : 'landscape') + '.jpg'
            a.click()
            setTimeout(() => URL.revokeObjectURL(href), 3500)
          },
          'image/jpeg',
          0.95,
        )
      } finally {
        w = 0
        redraw()
      }
    },
  }
  function panWorld(dx, dy, d = camFrame[3]) {
    const a = camFrame[4],
      b = camFrame[5],
      k = (0.71 * d * Math.max(1, (1.24 * node.clientHeight) / node.clientWidth)) / node.clientHeight
    const delta = [-dx * cos(a) - dy * sin(a) * sin(b), dy * cos(b), dx * sin(a) - dy * cos(a) * sin(b)]
    for (let i = 0; i < 3; i++)
      camFrame[i] = clamp(
        camFrame[i] + k * delta[i],
        original[i] - original[3] * 0.87,
        original[i] + original[3] * 0.87,
      )
  }
  function turn(x, y) {
    camFrame[4] -= x * 0.0068
    camFrame[5] = clamp(camFrame[5] + y * 0.0053, entry.g === 13 ? -0.68 : -0.083, 1.48)
  }
  const surface = node.parentElement
  const allow = (e) => !e.target.closest('button:not(.cw-pin),input,select,a,.cw-toolbar,.cw-bottom')
  function clear() {
    for (let id of fingers.keys()) {
      try {
        canvas.releasePointerCapture(id)
      } catch {}
    }
    fingers.clear()
    delete canvas.dataset.gesture
  }
  on(surface, 'pointerdown', (e) => {
    if (
      input.current.covered ||
      !allow(e) ||
      e.button > 2 ||
      (e.pointerType === 'touch' && !input.current.interact)
    )
      return
    if (e.pointerType === 'mouse') clear()
    if (fingers.size >= 2) return
    if (!e.target.closest('.cw-pin')) canvas.focus({ preventScroll: true })
    const pin = e.target.closest('.cw-pin')
    if (!pin || e.button !== 0) {
      try {
        canvas.setPointerCapture(e.pointerId)
      } catch {}
      e.preventDefault()
    }
    fingers.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      pan: e.button !== 0 || e.shiftKey,
      pin,
      started: false,
    })
    if (pin) pin.dataset.drag = '0'
    interrupt()
  })
  on(window, 'pointermove', (e) => {
    const d = fingers.get(e.pointerId)
    if (!d || input.current.covered) return
    if (e.pointerType === 'mouse' && !e.buttons) {
      clear()
      return
    }
    let dx = e.clientX - d.x,
      dy = e.clientY - d.y
    if (!d.started && Math.hypot(dx, dy) < 3) return
    if (!d.started && d.pin) {
      d.pin.dataset.drag = '1'
      try {
        canvas.setPointerCapture(e.pointerId)
      } catch {}
    }
    d.started = true
    if (fingers.size === 2) {
      let other = [...fingers.values()].find((x) => x !== d)
      const old = Math.hypot(other.x - d.x, other.y - d.y),
        next = Math.hypot(other.x - e.clientX, other.y - e.clientY)
      if (old > 6 && next > 6) ctrl.zoom(old / next)
      panWorld(dx / 2, dy / 2)
      canvas.dataset.gesture = 'pinch'
    } else if (d.pan || e.shiftKey) {
      panWorld(dx, dy)
      canvas.dataset.gesture = 'pan'
    } else {
      turn(dx, dy)
      canvas.dataset.gesture = 'orbit'
    }
    d.x = e.clientX
    d.y = e.clientY
    redraw()
  })
  const release = (e) => {
    fingers.delete(e.pointerId)
    if (!fingers.size) {
      delete canvas.dataset.gesture
      if (soft && input.current.paused) redraw()
    }
  }
  on(window, 'pointerup', release)
  on(window, 'pointercancel', release)
  on(canvas, 'lostpointercapture', release)
  on(window, 'blur', clear)
  on(document, 'fullscreenchange', clear)
  on(surface, 'contextmenu', (e) => {
    if (allow(e)) e.preventDefault()
  })
  on(surface, 'wheel', (e) => {
    if (input.current.covered || !allow(e) || e.ctrlKey || e.metaKey) return
    if (!input.current.interact && matchMedia('(max-width:740px)').matches) return
    const rect = node.getBoundingClientRect()
    e.preventDefault()
    ctrl.zoom(
      Math.exp(clamp(e.deltaY * (e.deltaMode ? 18 : 1) * 0.0016, -0.51, 0.51)),
      e.clientX - rect.x - rect.width / 2,
      e.clientY - rect.y - rect.height / 2,
    )
  })
  on(canvas, 'keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-', 'r', 'R', ' '].includes(e.key))
      return
    e.preventDefault()
    e.stopPropagation()
    interrupt()
    const x = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0,
      y = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0
    if (x || y) {
      if (e.shiftKey) panWorld(32 * x, 32 * y)
      else turn(x * 25, y * 22)
    } else if (e.key === ' ') notify.pause()
    else if (e.key.toLowerCase() === 'r') ctrl.preset(0)
    else ctrl.zoom(e.key === '-' ? 1.2 : 1 / 1.2)
    redraw()
  })
  const observer = new ResizeObserver(redraw)
  observer.observe(node)
  const intersection = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    if (visible) {
      prev = 0
      redraw()
    } else notify.silent()
  })
  intersection.observe(node)
  on(document, 'visibilitychange', () => {
    if (document.hidden) {
      clear()
      notify.silent()
    } else {
      prev = 0
      redraw()
    }
  })
  on(canvas, 'webglcontextlost', (e) => {
    e.preventDefault()
    fail(new Error('WebGL context lost'))
  })
  ctrl.destroy = () => {
    dead = true
    cancelAnimationFrame(raf)
    clear()
    observer.disconnect()
    intersection.disconnect()
    listen.abort()
    world.free()
    gl.dispose()
    gl.forceContextLoss()
    canvas.remove()
  }
  redraw()
  return ctrl
}

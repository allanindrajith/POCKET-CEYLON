// Historical 4.0 simulation for migration and compatibility tests. Excluded from the app.
import boundaries from '../src/atlas/divisions.json' with { type: 'json' }
import { closest } from '../src/world/math.js'
import { validPoint, gpsPoint, travel } from '../src/atlas/catalog.js'

// A location session exists only while the traveller is inspecting a fix.
// A permission denial must not trigger another request.
export function locateDevice(
  env,
  receive,
  { threshold = 35, wait = 35000, fallback = 11000, now = Date.now } = {},
) {
  let samples = [],
    discarded = [],
    settle,
    conflict = false,
    fallbackReading = false
  const stats = () => ({
    count: samples.length,
    rejections: [...discarded],
    conflict,
    fallback: fallbackReading,
  })
  const hide = () => {
    if (env.document?.hidden) finish('unavailable')
  }
  let closed = false,
    best,
    watching = false,
    watch,
    timer,
    extra,
    geolocation,
    fallbackStarted = false
  function cancel() {
    closed = true
    clearTimeout(timer)
    clearTimeout(settle)
    env.document?.removeEventListener?.('visibilitychange', hide)
    clearTimeout(extra)
    if (watch != null)
      try {
        geolocation.clearWatch(watch)
      } catch {}
    watch = null
  }
  function finish(code) {
    if (closed) return
    cancel()
    receive(code ? { error: code, stats: stats() } : { point: best, done: true, stats: stats() })
  }
  function error(e) {
    if (closed) return
    if (e?.code === 1 || e?.name === 'NotAllowedError' || e?.name === 'SecurityError') return finish('denied')
    if (!fallbackStarted && geolocation?.getCurrentPosition) return alternate()
    if (!best && watch == null) return finish(e?.code === 3 ? 'timeout' : 'unavailable')
  }
  function sample(pos, coarse = false) {
    if (closed) return
    const c = pos?.coords
    if (
      !c ||
      !Number.isFinite(c.longitude) ||
      !Number.isFinite(c.latitude) ||
      !Number.isFinite(c.accuracy) ||
      c.accuracy <= 0 ||
      c.accuracy > 999999 ||
      !Number.isFinite(pos.timestamp) ||
      now() - pos.timestamp > 15000 ||
      pos.timestamp > now() + 2000
    ) {
      discarded.push('stale')
      if (!watching && !best) finish('stale')
      return
    }
    const p = gpsPoint(c.longitude * 1e5, c.latitude * 1e5, c.accuracy)
    if (
      !validPoint(p) ||
      !Object.values(boundaries).some((rings) => rings.some((poly) => closest(poly, p.x, p.y) > -350))
    ) {
      discarded.push('outside')
      if (!best && !watching) finish('outside')
      return
    }
    if (best && pos.timestamp < best.timestamp) {
      discarded.push('older')
      return
    }
    p.timestamp = pos.timestamp
    const last = samples.at(-1)
    const agrees =
      last &&
      travel(p, last) <=
        Math.max(
          45,
          Math.hypot(last.accuracy, p.accuracy) * 1.5 +
            (Math.min(55, Math.max(c.speed || 0, 0) + 4) * (p.timestamp - last.timestamp)) / 1000,
        )
    if (coarse && best && (best.accuracy <= p.accuracy || !agrees)) {
      discarded.push('fallback')
      return
    }
    if (last && !agrees) {
      clearTimeout(settle)
      conflict = true
    }
    samples.push(p)
    if (agrees && conflict && samples.length >= 3) conflict = false
    if (best && agrees && p.accuracy > best.accuracy && best.timestamp + 5000 > p.timestamp) return
    best = p
    fallbackReading = coarse
    if (
      !watching ||
      (agrees && !conflict && p.accuracy <= threshold && last.accuracy <= Math.max(50, threshold * 2))
    )
      return finish()
    receive({ point: p, waiting: true, stats: stats() })
    if (!conflict && p.accuracy <= threshold) {
      clearTimeout(settle)
      settle = setTimeout(() => finish(), 1750)
    }
    if (!conflict && p.accuracy > threshold && !settle) settle = setTimeout(() => finish(), 12000)
  }
  function alternate() {
    if (closed || fallbackStarted || !geolocation?.getCurrentPosition) return
    fallbackStarted = true
    try {
      geolocation.getCurrentPosition((pos) => sample(pos, true), error, {
        enableHighAccuracy: false,
        maximumAge: 0,
        timeout: 10000,
      })
    } catch (e) {
      error(e)
    }
  }
  try {
    if (env.isSecureContext === false) {
      finish('insecure')
      return cancel
    }
    if (
      env.document?.permissionsPolicy?.allowsFeature?.('geolocation') === false ||
      env.document?.featurePolicy?.allowsFeature?.('geolocation') === false
    ) {
      finish('restricted')
      return cancel
    }
    geolocation = env.navigator?.geolocation
    if (!geolocation || (!geolocation.watchPosition && !geolocation.getCurrentPosition)) {
      finish('unsupported')
      return cancel
    }
    env.document?.addEventListener?.('visibilitychange', hide)
    timer = setTimeout(() => finish(best ? null : discarded.at(-1) || 'timeout'), wait)
    extra = setTimeout(alternate, fallback)
    const options = { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 }
    if (geolocation.watchPosition && geolocation.clearWatch) {
      watching = true
      const token = geolocation.watchPosition(sample, error, options)
      if (closed) geolocation.clearWatch(token)
      else watch = token
    } else geolocation.getCurrentPosition(sample, error, options)
  } catch (e) {
    if (e?.name === 'SecurityError' || e?.name === 'NotAllowedError') finish('denied')
    else if (!closed && geolocation?.getCurrentPosition) alternate()
    else finish('unsupported')
  }
  return cancel
}
export const geoHelp = {
  insecure:
    'Open the HTTPS version or run START-WINDOWS.cmd on your computer. An HTTP address on another device cannot request a location.',
  restricted:
    'Open this app in its own browser tab. The current frame or browser policy blocks device location.',
  unsupported: 'This browser has no location service here. Try a recent browser with HTTPS or localhost.',
  denied:
    'Location permission was denied. Allow location for this site in the browser and enable Location in device settings, then retry.',
  outside: 'This reading is outside Sri Lanka. Check the device location or select a place on the island.',
  stale: 'The device supplied an invalid or old position. Refresh your location or use a map pin.',
  timeout:
    'A fresh position did not arrive in time. Check location services, move to a clearer spot and retry.',
  unavailable:
    'This device could not determine a position. Check location settings, then retry or set the pin yourself.',
}

import { AudioGuide, stopGuide } from '../AudioGuide.jsx'
import { optionsFor } from './behaviour.js'
import React, { useRef, useState, useEffect } from 'react'
import {
  Sunrise,
  Volume2,
  VolumeX,
  Plus,
  Minus,
  Camera,
  RotateCcw,
  Maximize,
  Minimize,
  Play,
  Pause,
  ChevronRight,
  ChevronLeft,
  MapPin,
  ArrowDown,
  ScanEye,
  Move3d,
  Info,
  Leaf,
  ArrowUpRight,
  SkipForward,
  Bookmark,
} from 'lucide-react'
import { useAtlas } from '../atlas/state.js'
import { media } from '../places.js'
import { ambience } from './sound.js'
import { viewNames, groups, tourStops } from './catalog.js'
import { useWords } from './language.js'
export function Ico({ icon: Icon, label, children, ...rest }) {
  return (
    <button type="button" className="cw-ico" aria-label={label} title={label} {...rest}>
      <Icon size={18} />
      {children}
    </button>
  )
}
export function Star({ p, saved, toggle }) {
  const { l, name } = useWords(),
    active = saved.includes(p.id)
  return (
    <Ico
      icon={Bookmark}
      label={l(active ? 'Remove' : 'Save') + ' ' + name(p)}
      aria-pressed={active}
      onClick={() => toggle(p.id)}
    />
  )
}
export function Player({ p, detail, open, all, covered, saved, toggle, notes }) {
  const { l, name, lang } = useWords(),
    { mode, motion, back } = useAtlas()
  const node = useRef(),
    box = useRef(),
    driver = useRef(),
    input = useRef({}),
    sound = useRef(),
    initial = useRef(true)
  const mountain = p.g === 1,
    walk = p.g === 8,
    falls = p.g === 2,
    ele = p.g === 3
  const [phase, setPhase] = useState('loading'),
    [retry, attempt] = useState(0),
    [eco, power] = useState(false),
    [paused, pause] = useState(!motion),
    [full, expand] = useState(false),
    [interact, touch] = useState(false),
    [view, preset] = useState(0),
    [info, points] = useState(false),
    [pin, showPin] = useState(-1),
    [picture, choosePic] = useState(false),
    [index, slide] = useState(0),
    [flow, rate] = useState(1),
    [action, act] = useState('Natural rhythm'),
    [sky, light] = useState(mountain ? 0.527 : [0.916, 0.562, 0.11][mode]),
    [tour, run] = useState(false),
    [progress, seek] = useState(0),
    [audio, mute] = useState(false),
    [warn, warning] = useState('')
  const failed = phase === 'fallback',
    ready = phase === 'ready',
    stopAudio = () => {
      sound.current?.()
      sound.current = null
      mute(false)
    }
  function interrupt() {
    run(false)
    preset(-1)
  }
  function soundToggle() {
    if (audio) return stopAudio()
    try {
      stopGuide()
      sound.current = ambience(p.g)
      mute(true)
    } catch {
      warning('Audio is unavailable in this browser.')
    }
  }
  function select(i) {
    showPin(-1)
    run(false)
    seek(0)
    if (mountain && i === 3) light(0.526)
    driver.current?.preset(i)
    preset(i)
  }
  function start(reset = false) {
    if (tour && !reset) {
      run(false)
      pause(true)
      return
    }
    const f = progress >= 0.999 || reset ? 0 : progress
    if (mountain && f === 0) light(0.065)
    preset(-1)
    pause(false)
    run(true)
    seek(f)
    driver.current?.seek(f)
  }
  function scrub(f) {
    run(false)
    seek(f)
    driver.current?.seek(f)
    if (mountain) light(0.065 + 0.805 * f * f * (3 - 2 * f))
  }
  function togglePlay() {
    if (tour) run(false)
    pause((x) => !x)
  }
  Object.assign(input.current, {
    covered,
    sky,
    flow,
    action,
    low: eco,
    interact: interact || full,
    motion,
    paused,
    touring: tour,
    info,
  })
  useEffect(() => {
    if (!initial.current) {
      run(false)
      light([0.916, 0.562, 0.11][mode])
    }
    initial.current = false
  }, [mode])
  useEffect(() => {
    if (!motion) {
      pause(true)
      run(false)
    }
  }, [motion])
  useEffect(() => {
    if (covered) {
      stopGuide()
      stopAudio()
      run(false)
    }
  }, [covered])
  useEffect(() => {
    const hidden = () => {
      if (document.hidden) stopAudio()
    }
    document.addEventListener('visibilitychange', hidden)
    return () => document.removeEventListener('visibilitychange', hidden)
  }, [])
  useEffect(() => {
    if (full && covered) expand(false)
  }, [covered])
  useEffect(() => {
    let live = true
    setPhase('loading')
    preset(0)
    run(false)
    seek(0)
    const error = (e) => {
      if (live) {
        points(false)
        showPin(-1)
        console.warn('Wonders 3D unavailable', e)
        choosePic(false)
        setPhase('fallback')
        run(false)
        stopAudio()
      }
    }
    const load = async () => {
      try {
        const { mount } = await import('./viewport.js')
        if (!live) return
        driver.current = mount(node.current, p, input, {
          ready: () => live && setPhase('ready'),
          error,
          progress: (v, sky, end) => {
            if (!live) return
            seek(v)
            if (sky !== null) light(sky)
            if (end) run(false)
          },
          interrupted: interrupt,
          pause: togglePlay,
          silent: stopAudio,
        })
      } catch (e) {
        error(e)
      }
    }
    const r = requestAnimationFrame(load)
    return () => {
      live = false
      cancelAnimationFrame(r)
      driver.current?.destroy()
      driver.current = null
      sound.current?.()
      sound.current = null
    }
  }, [retry, eco, p.id])
  useEffect(() => {
    driver.current?.redraw()
  })
  useEffect(() => {
    if (!full) return
    const el = box.current,
      previous = document.activeElement
    el.focus()
    const esc = (e) => {
      if (e.key === 'Tab') {
        const nodes = [...el.querySelectorAll('button:enabled,canvas,input,select')].filter(
          (n) => n.offsetParent !== null,
        )
        const first = nodes[0],
          last = nodes.at(-1)
        if (e.shiftKey && (e.target === first || e.target === el)) {
          e.preventDefault()
          last?.focus()
        }
        if (!e.shiftKey && e.target === last) {
          e.preventDefault()
          first?.focus()
        }
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        expand(false)
      }
    }
    el.addEventListener('keydown', esc)
    return () => {
      el.removeEventListener('keydown', esc)
      previous?.focus?.({ preventScroll: true })
    }
  }, [full])
  const stops = tourStops[p.id],
    classify = p.animal
      ? 'Illustrated habitat'
      : mountain
        ? 'Illustrated time lapse'
        : 'Artistic reconstruction'
  const changePoint = (i) => {
    points(true)
    showPin(i === pin ? -1 : i)
  }
  const doPrimary = () => {
    if (failed) {
      if (detail) notes()
      else open(p)
    } else if (mountain || walk) start()
    else if (detail || ele) notes()
    else open(p)
  }
  const primary = failed
    ? detail
      ? 'Field notes'
      : 'Image gallery'
    : mountain || walk
      ? tour
        ? 'Pause'
        : progress >= 0.999
          ? 'Replay'
          : progress > 0
            ? 'Resume'
            : mountain
              ? 'Watch the sunrise'
              : 'Start walk'
      : ele
        ? 'Explore the animal'
        : detail
          ? 'Field notes'
          : 'View in 3D'
  const secondary = ele
    ? 'Where to observe'
    : !detail
      ? 'Explore all'
      : primary === 'Field notes'
        ? failed
          ? 'Back to gallery'
          : 'Model details'
        : 'Field notes'
  const secondaryAction = () => {
    if (secondary === 'Where to observe') notes(true)
    else if (secondary === 'Back to gallery') back()
    else if (secondary === 'Explore all') all()
    else if (secondary === 'Model details') {
      points(!info)
      showPin(-1)
    } else notes()
  }
  const Primary =
    mountain && !progress && !tour
      ? Sunrise
      : tour
        ? Pause
        : mountain || walk
          ? Play
          : detail || ele
            ? ScanEye
            : ArrowUpRight
  return (
    <div className="cw-hero">
      <div className="cw-copy">
        <div className="cw-kicker">
          <i />
          {l(groups[p.g])}
          {p.district && '  /  ' + p.district}
        </div>
        <h1 className={name(p).length > 17 ? 'cw-long' : ''}>{name(p)}</h1>
        {mountain ? (
          <div className="cw-native">
            {lang === 'si' ? 'Sri Pada' : 'ශ්‍රී පාදය'} <span>·</span> Adam’s Peak
          </div>
        ) : (
          lang !== 'en' && <div className="cw-native">{p.en}</div>
        )}
        <p>{p.story}</p>
        <AudioGuide scene={p} onStart={stopAudio} />
        <div className="cw-actions">
          <button
            className="cw-primary"
            disabled={phase === 'loading' && (mountain || walk)}
            onClick={doPrimary}
          >
            <Primary size={18} />
            {l(primary)}
          </button>
          <button className="cw-link" onClick={secondaryAction}>
            {l(secondary)}
            {secondary === 'Back to gallery' ? (
              <ChevronLeft size={16} />
            ) : secondary === 'Model details' ? (
              <Info size={16} />
            ) : (
              <ArrowDown size={16} />
            )}
          </button>
        </div>
        {!failed && mountain && (
          <div className="cw-sky">
            <div>
              <span>{l('Illustrated time lapse')}</span>
              <b>
                {l(
                  sky < 0.23 ? 'Night ascent' : sky < 0.45 ? 'First light' : sky < 0.68 ? 'Sunrise' : 'Morning',
                )}
              </b>
            </div>
            <input
              aria-label={l('Illustrated time lapse')}
              type="range"
              min="0"
              max="1"
              step=".005"
              value={sky}
              onChange={(e) => {
                run(false)
                light(+e.target.value)
              }}
            />
            <div className="cw-hours">
              {['Night ascent', 'First light', 'Sunrise', 'Morning'].map((v, i) => (
                <button
                  key={v}
                  onClick={() => {
                    run(false)
                    light([0.075, 0.351, 0.527, 0.937][i])
                  }}
                >
                  {l(v)}
                </button>
              ))}
            </div>
          </div>
        )}
        {!failed && falls && (
          <label className="cw-volume">
            {l('Flow')}
            <input
              aria-label={l('Flow')}
              type="range"
              min=".4"
              max="1.6"
              step=".05"
              value={flow}
              onChange={(e) => {
                rate(+e.target.value)
                pause(false)
              }}
            />
            <output>{flow.toFixed(2)}×</output>
          </label>
        )}
        {!failed && p.animal && (
          <label className="cw-volume">
            {l('Behaviour')}
            <select
              value={action}
              onChange={(e) => {
                act(e.target.value)
                pause(false)
              }}
            >
              {optionsFor(p.id).map((a) => (
                <option key={a} value={a}>
                  {l(a)}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <div
        className={'cw-player' + (full ? ' cw-full' : '')}
        data-model={p.id}
        data-status={phase}
        ref={box}
        tabIndex={-1}
      >
        <div className={'cw-scene' + (interact || full ? ' cw-engaged' : '')}>
          <img
            className="cw-cover"
            alt={p.story}
            src={failed && index ? media('/wonders/' + p.id + '-v' + index + '.webp') : p.photo}
          />
          <div ref={node} className="cw-web" aria-hidden={!ready} />
          <div className="cw-toolbar">
            <div className="cw-cluster">
              {full && <AudioGuide scene={p} compact onStart={stopAudio} />}
              {!failed && (
                <Ico icon={paused ? Play : Pause} label={l(paused ? 'Play' : 'Pause')} onClick={togglePlay} />
              )}
              <Ico
                icon={audio ? Volume2 : VolumeX}
                label={l('Sound')}
                aria-pressed={audio}
                onClick={soundToggle}
              />
              {!failed && (
                <Ico
                  icon={Info}
                  label={l('Model details')}
                  aria-pressed={info}
                  onClick={() => {
                    points(!info)
                    showPin(-1)
                  }}
                />
              )}
            </div>
            <div className="cw-cluster">
              <Star {...{ saved, toggle, p }} />
              {!failed && (
                <Ico
                  icon={Camera}
                  label={l('Take a postcard')}
                  disabled={!ready}
                  onClick={() => choosePic(!picture)}
                />
              )}
              <Ico
                icon={full ? Minimize : Maximize}
                label={l(full ? 'Exit full screen' : 'Full screen')}
                onClick={() => expand(!full)}
              />
            </div>
          </div>
          {picture && (
            <div className="cw-photo">
              {['Landscape', 'Portrait'].map((v, i) => (
                <button
                  key={v}
                  onClick={() => {
                    try {
                      driver.current?.postcard(!!i)
                    } catch {
                      warning('Postcard export failed. Please retry in a smaller viewer.')
                    }
                    choosePic(false)
                  }}
                >
                  {l(v)}
                </button>
              ))}
            </div>
          )}
          {p.points.map((label, i) => (
            <button
              className="cw-pin"
              key={label}
              hidden={!info || !ready}
              aria-label={label}
              onClick={(e) => {
                if (e.currentTarget.dataset.drag !== '1' || e.detail === 0) changePoint(i)
              }}
            >
              {i + 1}
            </button>
          ))}
          {!failed && (
            <div className="cw-cluster cw-side">
              <Ico icon={Plus} label={l('Zoom in')} onClick={() => driver.current?.zoom(0.8)} />
              <Ico icon={Minus} label={l('Zoom out')} onClick={() => driver.current?.zoom(1.25)} />
              <Ico icon={RotateCcw} label={l('Reset view')} onClick={() => select(0)} />
            </div>
          )}
          {info && pin >= 0 && (
            <button onClick={() => showPin(-1)} className="cw-readout">
              {pin + 1} · {p.points[pin]} ×
            </button>
          )}
          <div className="cw-bottom">
            {phase === 'loading' ? (
              <small className="cw-loading">3D …</small>
            ) : failed ? (
              <div className="cw-cluster">
                <Ico icon={ChevronLeft} label={l('Previous image')} onClick={() => slide((index + 2) % 3)} />
                <small>
                  {l('Image gallery')} · {index + 1}/3
                </small>
                <Ico icon={ChevronRight} label={l('Next image')} onClick={() => slide((index + 1) % 3)} />
              </div>
            ) : (
              <>
                <button className="cw-touch" aria-pressed={interact} onClick={() => touch(!interact)}>
                  <Move3d size={16} />
                  {l(interact ? 'Scroll page' : 'Interact')}
                </button>
                <small className="cw-hint">
                  <Move3d size={15} /> {lang === 'en' ? 'Drag to rotate · Scroll to zoom' : l('Rotate model')}
                </small>
              </>
            )}
            {failed ? (
              <button
                className="cw-touch cw-retry"
                onClick={() => {
                  stopAudio()
                  attempt((x) => x + 1)
                }}
              >
                {l('Retry 3D')}
              </button>
            ) : (
              <Ico
                icon={Leaf}
                aria-pressed={eco}
                label={l('Power saver')}
                onClick={() => {
                  stopAudio()
                  power(!eco)
                }}
              />
            )}
          </div>
        </div>
        {!failed && (
          <div className="cw-viewbar">
            {stops && (tour || progress > 0 || full || walk) ? (
              <div className="cw-timeline">
                <Ico
                  label={l(tour ? 'Pause' : progress >= 1 ? 'Replay' : 'Play')}
                  icon={tour ? Pause : Play}
                  onClick={() => start()}
                />
                <span>{l(stops[Math.min(3, Math.floor(progress * 4))])}</span>
                <input
                  aria-label={l(walk ? 'Start walk' : 'Guided ascent')}
                  type="range"
                  min="0"
                  max="1"
                  step=".002"
                  value={progress}
                  onChange={(e) => scrub(+e.target.value)}
                />
                <small>{Math.round(progress * 25)} / 25 s</small>
                <Ico
                  label={l('Skip')}
                  icon={SkipForward}
                  onClick={() => {
                    scrub(1)
                    run(false)
                  }}
                />
                <Ico label={l('Reset view')} icon={RotateCcw} onClick={() => select(0)} />
              </div>
            ) : (
              <div className="cw-presets">
                {viewNames(p).map((v, i) => (
                  <button key={v} aria-pressed={view === i} onClick={() => select(i)}>
                    {l(v)}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        {failed && (
          <div className="cw-viewbar">
            <small>WebGL unavailable · {l(classify)}</small>
          </div>
        )}
        {warn && <span role="status">{warn}</span>}
      </div>
      {walk && ready && (
        <div className="cw-walkframes">
          {viewNames(p).map((v, i) => (
            <button key={v} aria-pressed={view === i} onClick={() => select(i)}>
              {l(v)}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

import React, { useState, useRef, useEffect, useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Sun,
  Sunset,
  MoonStar,
  Bookmark,
  Play,
  Pause,
  Compass,
  Plus,
  Minus,
  LocateFixed,
  Expand,
  Shrink,
  MapPin,
  MapPinOff,
  Mouse,
  Search,
  MapPinned,
  Rotate3d,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Menu,
  Move,
  Route,
  CircleHelp,
} from 'lucide-react'
import { Volume2, VolumeX, RotateCcw, Headphones } from 'lucide-react'
import { narration, districts } from './narration.js'
import { places, indexed, art, guide, media } from './places.js'
import { start } from './world/engine.js'
import './app.css'

const read = (k, def) => {
  try {
    return JSON.parse(localStorage.getItem('pc-' + k) ?? 'null') ?? def
  } catch {
    return def
  }
}
const times = ['Day', 'Sunset', 'Night']

function Brand({ onClick }) {
  return (
    <button className="brand" onClick={onClick} aria-label="Pocket Ceylon home">
      <svg width="54" height="51" viewBox="0 0 64 56" fill="none" aria-hidden="true">
        <defs>
          <mask id="palm">
            <path fill="white" d="M0 0h64v56H0Z" />
            <path
              fill="black"
              d="M29 46q-1-13-7-25q-8 2-9 12q-4-11 6-15q-9-3-15 3Q8 10 19 14Q14 8 8 9Q17 3 23 13Q25 4 34 4Q28 6 27 13Q38 6 44 17Q33 13 28 18Q37 17 37 28Q33 21 25 21Q31 29 34 43Z"
            />
          </mask>
        </defs>
        <circle cx="30" cy="23.8" r="22.2" fill="#ffd16d" mask="url(#palm)" />
        <path
          d="M4 43Q18 39 32 43T60 43M9 48Q20 45 31 48T55 48M19 53Q25 52 32 53T46 53"
          stroke="#fff9e6"
          strokeWidth="2.65"
          strokeLinecap="round"
        />
      </svg>
      <span>Pocket Ceylon</span>
    </button>
  )
}
function IconButton({ name, children, extra = '', ...props }) {
  return (
    <button aria-label={name} title={name} className={'icon ' + extra} {...props}>
      {children}
    </button>
  )
}
function Times({ mood, setMood }) {
  const { t } = useText()
  return (
    <div role="group" aria-label="Time of day" className="times glass">
      {[Sun, Sunset, MoonStar].map((Icon, i) => (
        <IconButton
          extra="time"
          key={times[i]}
          name={t(times[i])}
          aria-pressed={mood === i}
          onClick={() => setMood(i)}
        >
          <Icon size={19} />
        </IconButton>
      ))}
    </div>
  )
}
function Rose({ click }) {
  return (
    <button
      type="button"
      className="rose"
      onClick={click}
      aria-label="Reset island orientation"
      title="Reset island orientation"
    >
      <svg width="82" height="82" viewBox="-50 -50 100 100" fill="none" aria-hidden="true">
        <circle r="32" stroke="currentColor" strokeOpacity=".44" />
        <circle r="28" stroke="currentColor" strokeOpacity=".53" strokeDasharray="1 3.4" />
        <g className="needle">
          <text x="0" y="-36" textAnchor="middle" fill="#fff7d9" fontSize="13" fontWeight="700">
            N
          </text>
          {[0, 90, 180, 270].map((deg) => (
            <g transform={'rotate(' + deg + ')'} key={deg}>
              <path d="M0 -30L6 0H0Z" fill={deg === 0 ? '#ffc342' : '#d8eae5'} />
              <path d="M0 -30L-6 0H0Z" fill={deg === 0 ? '#fff1b5' : '#83b9bb'} />
            </g>
          ))}
          <circle r="4" fill="#003d4c" stroke="#ffe5a6" strokeWidth="1.8" />
        </g>
      </svg>
    </button>
  )
}
function BookmarkBtn({ place, picked, onToggle, compact = false }) {
  const label = picked ? 'Saved to trip' : 'Add to trip'
  return (
    <button
      className={compact ? 'save-button icon' : 'add-trip action'}
      aria-label={(picked ? 'Remove ' : 'Save ') + place.name + (picked ? ' from trip' : ' to trip')}
      aria-pressed={picked}
      title={label}
      onClick={() => onToggle(place.id)}
    >
      <Bookmark size={18} fill={picked ? 'currentColor' : 'none'} />
      {!compact && label}
    </button>
  )
}
function Story({
  place,
  picked,
  toggle,
  dismiss,
  go,
  previous,
  playing,
  setPlay,
  tour,
  tourKey,
  muted,
  toggleVoice,
  replay,
  order,
  restart,
}) {
  const { t } = useText()
  const spoken = tour && !tour.personal && narration[place.id]
  const index = tour?.index ?? order.indexOf(place.id)
  return (
    <section className="drawer story glass" aria-labelledby="place-title">
      <div className="card-image" key={place.photo}>
        {place.photo ? <img src={art(place.photo)} alt={place.spot} /> : <MapPin size={88} />}
      </div>
      <div className="story-bar">
        <button onClick={() => dismiss()} className="go-back">
          <ChevronLeft size={18} />
          {previous === 'trip' ? 'My trip' : previous === 'places' ? 'Destinations' : 'Island'}
        </button>
        <IconButton name="Close destination" onClick={() => dismiss(true)}>
          <X />
        </IconButton>
      </div>
      <div className="story-text" key={place.id}>
        <div className="type">
          <MapPin size={14} />
          {spoken ? districts[place.id] + ' ' + t('District') : place.region}
        </div>
        <h2 id="place-title" aria-live="polite">
          {place.name}
        </h2>
        <h3>{place.spot}</h3>
        {spoken && (
          <div className="voiceBar" lang="en">
            <button
              type="button"
              aria-pressed={!muted}
              onClick={toggleVoice}
              aria-label={muted ? 'Unmute guide' : 'Mute guide'}
            >
              {muted ? <VolumeX size={17} /> : <Volume2 size={17} />} {muted ? 'Sound off' : 'English audio'}
            </button>
            <button type="button" onClick={replay} aria-label="Replay narration">
              <RotateCcw size={15} />
              Replay
            </button>
          </div>
        )}
        <p lang="en">{spoken || place.note}</p>
        <p className="insight">{place.focus}</p>
      </div>
      <div className="story-controls">
        <BookmarkBtn place={place} picked={picked} onToggle={toggle} />
        {tour && (
          <div className="tour-timer">
            <span key={tourKey} style={{ animationPlayState: playing ? 'running' : 'paused' }} />
          </div>
        )}
        <div className="steps">
          <div>
            <span>
              {tour ? (tour.personal ? 'Tour' : 'Island tour') : 'Place'} {index + 1} / {order.length}
            </span>
          </div>
          {order.length > 1 && (
            <IconButton name="Previous destination" onClick={() => go(-1)}>
              <ChevronLeft />
            </IconButton>
          )}
          <IconButton
            name={tour ? (playing ? 'Pause tour' : 'Resume tour') : 'Tour from here'}
            extra="playback"
            onClick={tour ? () => setPlay(!playing) : restart}
          >
            {tour && playing ? (
              <Pause size={16} fill="currentColor" />
            ) : (
              <Play size={16} fill="currentColor" />
            )}
          </IconButton>
          <IconButton
            name={index === order.length - 1 && tour ? 'Finish tour' : 'Next destination'}
            onClick={() => go(1)}
          >
            {index === order.length - 1 && tour ? <Check /> : <ChevronRight />}
          </IconButton>
        </div>
      </div>
    </section>
  )
}
function Help({ onClose, motion, toggleMotion, mode }) {
  const modal = useRef()
  useEffect(() => {
    const d = modal.current
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={modal}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === modal.current) onClose()
      }}
      aria-labelledby="help-title"
    >
      <div className="help-content glass">
        <div className="drawer-top">
          <h2 id="help-title">Island controls</h2>
          <IconButton name="Close help" onClick={onClose}>
            <X />
          </IconButton>
        </div>
        <ul>
          <li>
            <Rotate3d />
            <div>
              <strong>Rotate & tilt</strong>
              <p>
                Left-drag to turn a place model or the island. On the 3D route, right-drag to turn and
                left-drag to move.
              </p>
            </div>
          </li>
          <li>
            <Mouse />
            <div>
              <strong>Zoom & pan</strong>
              <p>
                Scroll or pinch to see nearby sights. Select a pin to open it. Shift-drag to move the view.
              </p>
            </div>
          </li>
          <li>
            <MapPin />
            <div>
              <strong>Explore the island</strong>
              <p>
                Start island tour for nine short audio guides. Use Destinations to explore, Plan a route to
                add stops and My trip to save a PDF.
              </p>
            </div>
          </li>
          <li>
            <Move />
            <div>
              <strong>Keyboard</strong>
              <p>Use the arrow keys and + or − to explore. R resets the view. Escape closes a panel.</p>
            </div>
          </li>
        </ul>
        <button className="motion" role="switch" aria-checked={motion} onClick={toggleMotion}>
          Island animations <span />
        </button>
        <p className="fine">
          Dotted lines illustrate the classic tour. Use Plan a route for roads and walking paths. Times are
          estimates. Trips are saved locally. © OpenStreetMap contributors, ODbL. Open a place for sourcing.
        </p>
        <small>{mode} · Pocket Ceylon</small>
      </div>
    </dialog>
  )
}

import { lazy, Suspense } from 'react'
import { areas, classic, get, travel } from './atlas/catalog.js'
import { useSession, State, areaPage } from './atlas/state.js'
import { Language, useText } from './atlas/i18n.js'
import { write } from './atlas/plans.js'
import './atlas.css'
import './upgrade.css'
import './atelier.css'
import './discover.css'
import './quick.css'
const Quick = lazy(() => import('./atlas/Quick.jsx'))
const Wonders = lazy(() => import('./wonders/Wonders.jsx'))
const Desk = lazy(() => import('./atlas/Desk.jsx'))
import { anchors } from './atlas/zoom.js'
import './visitor.css'
import './atlas/upgrade.css'
import MapPlaces from './atlas/MapPlaces.jsx'
function Wrapper() {
  const [alert, toast] = useState(''),
    timer = useRef()
  const say = (text) => {
    clearTimeout(timer.current)
    toast(text)
    timer.current = setTimeout(() => toast(''), 2900)
  }
  const state = useSession(say)
  return (
    <Language.Provider value={state.lang}>
      <App a={state} alert={alert} />
    </Language.Provider>
  )
}
function App({ a, alert }) {
  const { t, lang } = useText(),
    { v, book, go, back, setLang } = a
  const [quick, setQuick] = useState('')
  useEffect(() => setQuick(''), [a.index, v.page])
  const [mood, setMood] = useState(() => ([0, 1, 2].includes(read('light', 0)) ? read('light', 0) : 0))
  const [motion, setMotion] = useState(() =>
    read('motion', !matchMedia('(prefers-reduced-motion: reduce)').matches),
  )
  const [menu, showMenu] = useState(false),
    [quiet, focus] = useState(false),
    [pins, setPins] = useState(true),
    [help, setHelp] = useState(false)
  const [mode, setMode] = useState(''),
    [version, bump] = useState(0),
    [hidden, setHidden] = useState(document.hidden)
  const [tour, setTour] = useState(null),
    [playing, play] = useState(false),
    [serial, rewind] = useState(0)
  const root = useRef(),
    handler = useRef(),
    sightIndex = useRef(),
    api = useRef(),
    timer = useRef(12000),
    voice = useRef(null)
  const [muted, setMuted] = useState(() => read('voiceOff', false))
  const desk = v.page !== 'island',
    runTour = !!tour && playing && !menu && !help && !hidden && !quick && !desk
  const id = tour?.order[tour.index],
    spot = tour?.personal ? get(id) : null
  const detail = spot
    ? places
        .slice()
        .sort(
          (p, q) => travel(spot, areas[p.id] || get('yala')) - travel(spot, areas[q.id] || get('yala')),
        )[0].id
    : id
  const story = spot
    ? {
        ...indexed[detail],
        name: spot.name,
        spot: areas[spot.area].name,
        region: areas[spot.area].pr,
        photo: spot.photo || areas[spot.area].cover,
        note: spot.kind + ' · Suggested visit ' + spot.visit + ' minutes.',
        focus: 'The island shows the nearest classic landmark. Open the place guide for its map.',
      }
    : indexed[id]
  const cfg = {
    points: anchors,
    showNames: pins,
    lang,
    detail: detail || '',
    mood,
    quiet,
    inspect: desk ? 'desk' : '',
    motion,
    touring: runTour,
    paused: desk,
    route: tour && !tour.personal ? guide : null,
  }
  useEffect(() => {
    if (!mode && !desk) return
    const splash = document.getElementById('arrival')
    if (!splash) return
    splash.classList.add('arrived')
    const timer = setTimeout(() => splash.remove(), 560)
    return () => clearTimeout(timer)
  }, [mode, desk])
  const audioId = tour && !tour.personal ? id : null
  function replay() {
    if (muted) setMuted(false)
    play(true)
    rewind((n) => n + 1)
  }
  function toggleVoice() {
    if (muted) {
      replay()
      return
    }
    setMuted(true)
  }
  useLayoutEffect(() => {
    const el = voice.current
    el.pause()
    if (audioId && narration[audioId]) {
      el.src = media('/audio/' + audioId + '.mp3')
      el.load()
    } else if (el.hasAttribute('src')) {
      el.removeAttribute('src')
      el.load()
    }
  }, [serial, audioId])
  useEffect(() => {
    const el = voice.current
    write('voiceOff', muted)
    if (!runTour || !audioId || muted || el.ended) return
    let current = true
    el.play().catch((e) => {
      if (!current || e.name === 'AbortError') return
      setMuted(true)
      a.say('Audio paused. Tap Replay to listen or read along.')
    })
    return () => {
      current = false
      el.pause()
    }
  }, [audioId, serial, runTour, muted])
  function ctrl(k) {
    api.current?.control(k)
  }
  function stop() {
    setTour(null)
    play(false)
  }
  function begin(order = guide, personal = false) {
    if (desk) go('island')
    showMenu(false)
    setTour({ order, index: 0, personal })
    play(true)
    rewind((i) => i + 1)
  }
  function step(d) {
    const index = tour.index + d
    if (index >= tour.order.length) {
      stop()
      a.say('Tour complete · ' + tour.order.length + ' stops')
      return
    }
    setTour({ ...tour, index: (index + tour.order.length) % tour.order.length })
    rewind((i) => i + 1)
  }
  function navTo(n) {
    showMenu(false)
    if (n === 'wonders' && !desk) {
      a.view.current.island = api.current?.snapshot()
      a.view.current.wondersTour = tour
    }
    if (n === 'wonders' && v.page === 'wonders' && !v.id) return
    focus(false)
    stop()
    if (n === 'island' && !desk) ctrl('reset')
    else go(n)
  }
  function open(id) {
    if (!desk && !tour) {
      a.view.current.island = api.current?.snapshot()
      if (get(id)?.kind) {
        a.open(get(id))
        return
      }
      navTo(areaPage(id === 'yala' ? 'kirinde' : id, 'All', id === 'yala' ? { selected: 'yala' } : {}))
    }
  }
  handler.current = {
    sightIndex,
    ready: setMode,
    retry: () => bump((i) => i + 1),
    error: () => setMode('error'),
    interrupt: () => play(false),
    open,
  }
  useLayoutEffect(() => {
    const e = start(root.current, handler, cfg)
    api.current = e
    return () => e.dispose()
  }, [version])
  useLayoutEffect(() => {
    api.current?.set(cfg)
    if (!desk && a.memory.island && !tour) api.current.restore(a.memory.island)
  }, [desk, mood, quiet, runTour, motion, detail, pins, a.index, lang])
  useLayoutEffect(() => {
    const current = api.current
    let active = true
    const draw = () => {
      if (active) current?.relayout()
    }
    document.fonts.ready.then(draw)
    const frame = requestAnimationFrame(draw)
    return () => {
      active = false
      cancelAnimationFrame(frame)
    }
  }, [lang, desk])
  // Return to the same island story in a paused state. Audio requires a fresh gesture.
  useEffect(() => {
    if (!desk && a.memory.wondersTour) {
      setTour(a.memory.wondersTour)
      play(false)
    }
  }, [a.index, desk])
  useEffect(() => {
    if (desk) {
      stop()
      focus(false)
    }
  }, [desk])
  useEffect(() => {
    write('light', mood)
    write('motion', motion)
  }, [mood, motion])
  useEffect(() => {
    timer.current = 12000
  }, [serial])
  useEffect(() => {
    if (!runTour) return
    const time = performance.now(),
      i = setTimeout(() => {
        const el = voice.current
        if (audioId && !el.paused && el.duration > el.currentTime && el.currentTime > 0) {
          // Leave the final words intact on a slow first download.
          el.onended = () => step(1)
          safety = setTimeout(() => step(1), Math.min(12000, 1500 + 1000 * (el.duration - el.currentTime)))
        } else step(1)
      }, timer.current)
    let safety
    const el = voice.current
    return () => {
      clearTimeout(i)
      clearTimeout(safety)
      el.onended = null
      timer.current = Math.max(0, timer.current - performance.now() + time)
    }
  }, [runTour, serial])
  useEffect(() => {
    const on = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [])
  useEffect(() => {
    function key(e) {
      if (
        quick ||
        document.querySelector('dialog[open]') ||
        help ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.defaultPrevented
      )
        return
      if (e.key === '/' && !quiet && !menu && !tour && !desk && !e.target.closest('input,textarea,select')) {
        e.preventDefault()
        setQuick('search')
        return
      }
      if (e.key === 'Escape') {
        if (menu) showMenu(false)
        else if (tour) stop()
        else if (desk) back()
        else if (quiet) focus(false)
        else ctrl('reset')
        return
      }
      if (desk || e.target.closest('input,textarea,select,summary,button')) return
      const k = {
        ArrowRight: 'right',
        ArrowLeft: 'left',
        ArrowDown: 'down',
        ArrowUp: 'up',
        '+': 'in',
        '=': 'in',
        '-': 'out',
        r: 'reset',
        R: 'reset',
      }[e.key]
      if (k) {
        e.preventDefault()
        ctrl(k)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const nav = (
    <>
      {[
        ['island', 'Explore'],
        ['browse', 'Destinations'],
        ['plan', 'Plan a route'],
        ['trip', 'My trip'],
        ['wonders', 'Wonders'],
      ].map(([k, n]) => (
        <button
          key={k}
          aria-current={
            k === v.page ||
            (k === 'browse' && ['place', 'area', 'guide'].includes(v.page)) ||
            (k === 'plan' && v.page === 'preview')
              ? 'page'
              : undefined
          }
          onClick={() => navTo(k)}
        >
          {t(n)}
          {k === 'trip' && book.length > 0 && <b>{book.length}</b>}
        </button>
      ))}
    </>
  )
  const languages = (
    <select className="lang" value={lang} aria-label="Language" onChange={(e) => setLang(e.target.value)}>
      <option value="en">EN</option>
      <option value="si">සිං</option>
      <option value="ta">த</option>
    </select>
  )
  const scoped = { ...a, setQuick, mode: mood, motion, personal: (ids) => begin(ids, true) }
  return (
    <State.Provider value={scoped}>
      <audio ref={voice} preload="auto" aria-hidden="true" />
      <main
        ref={root}
        className={
          'app tone-' +
          mood +
          (quiet ? ' quiet' : '') +
          (desk || tour ? ' busy' : '') +
          (desk ? ' work' : '') +
          (tour ? ' closeup' : '') +
          (mode && mode !== 'error' ? ' ready' : '') +
          (motion ? '' : ' still')
        }
        aria-label={v.page === 'wonders' ? 'Ceylon Wonders' : 'Pocket Ceylon island map'}
      >
        <div className="sea" style={{ backgroundImage: 'url("' + art('ocean') + '")' }} />
        <div className="reef" style={{ backgroundImage: 'url("' + art('reef') + '")' }} />
        <div className="sheen" />
        <div
          className="mesh"
          aria-label="3D Sri Lanka. Drag to rotate."
          role="application"
          tabIndex={desk ? -1 : 0}
        />
        <canvas className="light-layer" aria-hidden="true" />
        <div className="vignette" />
        <div
          className={'labels ' + (desk || tour || quiet || !pins ? 'suppressed' : '')}
          aria-hidden={!!(desk || tour || quiet || !pins)}
        >
          <div className="sightLayer" />
          {anchors.map((p) => (
            <button
              key={p.id}
              data-pin={p.id}
              onClick={() => open(p.id)}
              tabIndex={desk || tour || quiet || !pins ? -1 : 0}
              className={'pin ' + (book.includes(classic[p.id]) ? 'chosen' : '')}
              aria-label={'Explore ' + p.name}
            >
              <i />
              <span>
                {areas[p.id]?.[lang] || p.name}
                <b>{p.count}</b>
              </span>
            </button>
          ))}
        </div>
        <header>
          <Brand onClick={() => navTo('island')} />
          <nav className="wide-nav">{nav}</nav>
          <div className="right">
            <Times mood={mood} setMood={setMood} />
            {languages}
            <IconButton name="Island controls" extra="glass help-button" onClick={() => setHelp(true)}>
              <CircleHelp size={20} />
            </IconButton>
            <IconButton
              name={menu ? 'Close menu' : 'Open menu'}
              extra="nav-toggle"
              aria-expanded={menu}
              onClick={() => showMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </IconButton>
          </div>
        </header>
        {menu && (
          <>
            <button className="scrim" aria-label="Dismiss menu" onClick={() => showMenu(false)} />
            <nav className="mobile-nav glass">
              {nav}
              <button
                onClick={() => {
                  showMenu(false)
                  setHelp(true)
                }}
              >
                {t('Island controls')}
              </button>
              {!desk && (
                <>
                  <button
                    onClick={() => {
                      setPins(!pins)
                      showMenu(false)
                    }}
                  >
                    {t(pins ? 'Hide labels' : 'Show labels')}
                  </button>
                  <button
                    onClick={() => {
                      showMenu(false)
                      focus(true)
                    }}
                  >
                    {t('Immersive view')}
                  </button>
                </>
              )}
            </nav>
          </>
        )}
        {!desk && !tour && !quiet && (
          <>
            <section className="intro">
              <div className="eyebrow">
                <i /> {t('Interactive 3D atlas')}
              </div>
              <h1>
                {t('Explore')} <em>{t('Sri Lanka')}</em>
              </h1>
              <p>{t('Discover the island in miniature, then plan your own journey.')}</p>
              <div className="quickLaunch">
                <button onClick={() => setQuick('search')} aria-haspopup="dialog">
                  <Search size={18} />
                  {t('Find places')}
                  <kbd aria-hidden="true">/</kbd>
                </button>
                <button onClick={() => setQuick('trips')} aria-haspopup="dialog">
                  <MapPinned size={17} />
                  {t('Day trips')}
                </button>
              </div>
              <div className="homeActions">
                <button className="action yellow" onClick={() => navTo('plan')}>
                  <Route size={17} />
                  {t('Plan a route')}
                </button>
                <button className="action" title="9 stops · English audio guide" onClick={() => begin()}>
                  <Headphones size={17} />
                  {t('Start island tour')}
                </button>
              </div>
            </section>
            {pins && <MapPlaces ref={sightIndex} home choose={(p) => open(p.id)} />}
            <div className="tips">
              <span>
                <Rotate3d size={20} /> {t('Drag to rotate')}
              </span>
              <i />
              <span>
                <Mouse size={17} /> {t('Zoom in for local sights')}
              </span>
            </div>
          </>
        )}
        {tour && story && (
          <Story
            place={{ ...story, id }}
            picked={book.includes(spot ? id : classic[id])}
            toggle={() => a.toggle(spot ? id : classic[id])}
            previous="island"
            dismiss={stop}
            go={step}
            playing={runTour}
            setPlay={play}
            tour={tour}
            tourKey={serial}
            {...{ muted, toggleVoice, replay }}
            order={tour.order}
            restart={begin}
          />
        )}
        {!desk && (
          <div className="tools" role="group">
            <div className="glass zoom-set">
              <IconButton name="Zoom in" onClick={() => ctrl('in')}>
                <Plus />
              </IconButton>
              <IconButton name="Zoom out" onClick={() => ctrl('out')}>
                <Minus />
              </IconButton>
            </div>
            <IconButton name="Reset view" extra="glass" onClick={() => ctrl('reset')}>
              <LocateFixed />
            </IconButton>
            {!quiet && !tour && (
              <IconButton
                name={pins ? 'Hide place labels' : 'Show place labels'}
                extra="glass marker"
                onClick={() => setPins(!pins)}
              >
                {pins ? <MapPin /> : <MapPinOff />}
              </IconButton>
            )}
            {!tour && (
              <IconButton
                name={quiet ? 'Exit immersive view' : 'Immersive view'}
                extra="glass expand"
                onClick={() => focus(!quiet)}
              >
                {quiet ? <Shrink /> : <Expand />}
              </IconButton>
            )}
          </div>
        )}
        <Rose click={() => ctrl('reset')} />
        {quiet && (
          <div className="small-clock">
            <Times mood={mood} setMood={setMood} />
          </div>
        )}
        {desk && (
          <Suspense fallback={<div className="loading">Opening atlas…</div>}>
            {v.page === 'wonders' ? (
              <Wonders key={a.index + '-' + v.id} covered={menu || help} />
            ) : (
              <Desk key={a.index + '-' + v.page + '-' + v.id} />
            )}
          </Suspense>
        )}
        {quick && (
          <Suspense fallback={<div className="loading">{t('Search')}…</div>}>
            <Quick initial={quick} close={() => setQuick('')} />
          </Suspense>
        )}
        {help && (
          <Help
            onClose={() => setHelp(false)}
            motion={motion}
            toggleMotion={() => setMotion(!motion)}
            mode={mode}
          />
        )}
        {alert && (
          <p className="notice glass" role="status">
            {typeof alert === 'string' && alert.includes('Stop added') && a.undo ? (
              <>
                {t('Stop added')} <button onClick={a.revert}>{t('Undo')}</button>
              </>
            ) : (
              alert
            )}
          </p>
        )}
        {mode === 'error' && !desk && (
          <div className="loading">
            Island unavailable.
            <ButtonRetry
              onClick={() => {
                setMode('')
                bump((i) => i + 1)
              }}
            />
            <button onClick={() => go('browse')}>Open map</button>
          </div>
        )}
      </main>
    </State.Provider>
  )
}
function ButtonRetry({ onClick }) {
  return (
    <button className="action" onClick={onClick}>
      Try again
    </button>
  )
}
createRoot(document.getElementById('root')).render(<Wrapper />)

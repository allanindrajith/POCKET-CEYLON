import { AudioGuide } from '../AudioGuide.jsx'
import { optionsFor } from '../wonders/behaviour.js'
import React, { useRef, useState, useEffect, useLayoutEffect } from 'react'
import {
  ArrowUpRight,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
  Pause,
  Play,
  Maximize,
  Minimize,
  Plus,
  Minus,
  Orbit,
  MapPin,
  Camera,
  Map as MapIcon,
  Box,
  SearchX,
} from 'lucide-react'
import { credits, imageFor, picture, districtOf } from './catalog.js'
import { useAtlas } from './state.js'
import { useWords } from '../wonders/language.js'
import { useText } from './i18n.js'
import { media } from '../places.js'
import { Art } from './UI.jsx'
import { byId, scenes, viewNames } from '../wonders/catalog.js'
import { parks, cascades, naturalModels, studyThumb } from './nature.js'
import './nature.css'

const named = Object.fromEntries(scenes.filter((x) => !x.animal && x.ref !== '-').map((x) => [x.ref, x.id]))
const wildlife = [
  'elephant',
  'leopard',
  'spotted-deer',
  'sambar',
  'sloth-bear',
  'crocodile',
  'turtle',
  'peafowl',
  'junglefowl',
  'dehiwala',
  'pinnawala',
  'minneriya',
  'udawalawe',
  'bundala',
  'wilpattu',
  'yala',
]
const falls = Array.from(new Set(Object.values(cascades)))
const beach = ['bentota', 'mirissa', 'nilaveli', 'hiriketiya', 'arugam-bay', 'pasikudah', 'casuarina']
const habitatOrder = Object.keys(parks)
function item(p, model = named[p.id]) {
  const custom = model?.startsWith('cascade-')
  const entry = custom
    ? {
        ...byId.dunhinda,
        id: model,
        photo: studyThumb(p),
        en: p.name,
        si: p.si || p.name,
        ta: p.ta || p.name,
        ref: p.id,
      }
    : byId[model]
  return { key: p.id + '/' + (model || ''), p, entry, custom, credit: credits[imageFor(p)] }
}
function deck(list, single, kind, quick) {
  if (single) return naturalModels(single).map((model) => item(single, model))
  const byPlace = new Map(list.map((p) => [p.id, p]))
  const featured = []
  const add = (id, model) => {
    if (byPlace.has(id)) featured.push(item(byPlace.get(id), model))
  }
  if (kind === 'Wildlife')
    for (const model of wildlife) {
      // Restrict every location and every habitat link to the actual results.
      const id = habitatOrder.find((id) => byPlace.has(id) && parks[id].includes(model))
      if (id) add(id, model)
    }
  if (kind === 'Waterfall' || kind === 'Beach') {
    for (const model of kind === 'Waterfall' ? falls : beach) add(byId[model].ref, model)
  }
  if (featured.length > 1) return featured
  const have = new Set(featured.map((a) => a.p.id))
  const sorted = quick
    ? list
    : [...list].sort(
        (a, b) =>
          Number(Boolean(named[b.id] || credits[imageFor(b)])) -
          Number(Boolean(named[a.id] || credits[imageFor(a)])),
      )
  for (const p of sorted) {
    if (have.has(p.id)) continue
    featured.push(item(p, naturalModels(p)[0] || named[p.id]))
    if (featured.length >= 14) break
  }
  return featured
}
const noop = () => {}
function Icon({ icon: Glyph, label, ...props }) {
  return (
    <button type="button" title={label} aria-label={label} {...props}>
      <Glyph size={18} />
    </button>
  )
}
function ZoomImage({ src, label, scale, zoom }) {
  const holder = useRef(),
    start = useRef()
  const [shift, move] = useState([0, 0])
  useEffect(() => {
    move([0, 0])
  }, [src, scale])
  useEffect(() => {
    const box = holder.current
    function wheel(e) {
      if (e.ctrlKey || e.metaKey) return
      e.preventDefault()
      zoom(e.deltaY < 0 ? 1.18 : 1 / 1.18)
    }
    box.addEventListener('wheel', wheel, { passive: false })
    return () => box.removeEventListener('wheel', wheel)
  }, [zoom])
  return (
    <div
      className="ns-zoomphoto"
      ref={holder}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        start.current = [e.clientX - shift[0], e.clientY - shift[1]]
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        if (!start.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return
        const el = e.currentTarget
        const dim = [el.clientWidth, el.clientHeight]
        move(
          [e.clientX, e.clientY].map((x, i) => {
            const d = (dim[i] * (scale - 1)) / 2
            return Math.max(-d, Math.min(d, x - start.current[i]))
          }),
        )
      }}
      onLostPointerCapture={() => (start.current = null)}
    >
      <img
        draggable="false"
        alt={label}
        src={src}
        style={{ transform: 'translate(' + shift[0] + 'px,' + shift[1] + 'px) scale(' + scale + ')' }}
      />
    </div>
  )
}
function Study({ data, full, toggleFull, single, planner }) {
  const { entry, p, credit, custom } = data
  const { motion, mode, go, open, patch } = useAtlas()
  const { name, lang } = useText()
  const { l: t } = useWords()
  const host = useRef(null),
    driver = useRef(),
    input = useRef({})
  const [status, phase] = useState(entry ? 'loading' : 'still'),
    [index, setIndex] = useState(0),
    [pause, stop] = useState(!motion),
    [photo, showPhoto] = useState(!!credit && !entry),
    [scale, resize] = useState(1),
    [action, act] = useState('Natural rhythm'),
    [rate, flow] = useState(1)
  const ready = status === 'ready',
    error = status === 'error'
  const title = entry?.animal ? entry[lang] || entry.en : name(p)
  const label = entry?.animal
    ? t('Wildlife') + ' · ' + t('3D study')
    : [districtOf(p), p.kind || p.pr].filter(Boolean).join('  /  ')
  const views = entry ? viewNames(entry) : []
  const noAnimation = !ready || photo
  const togglePause = () => stop((x) => !x)
  Object.assign(input.current, {
    interact: true,
    paused: pause,
    touring: false,
    sky: entry?.g === 1 ? [0.527, 0.395, 0.09][mode] : [0.96, 0.68, 0.37][mode],
    low: false,
    covered: photo,
    motion,
    flow: rate,
    action,
    info: false,
  })
  useEffect(() => {
    if (!motion) stop(true)
  }, [motion])
  useEffect(() => {
    if (!entry) return
    let alive = true
    const failed = () => {
      if (!alive) return
      phase('error')
      driver.current?.destroy()
      driver.current = null
    }
    const r = requestAnimationFrame(async () => {
      try {
        const { mount } = await import('../wonders/viewport.js')
        if (!alive) return
        driver.current = mount(host.current, entry, input, {
          ready: () => alive && phase('ready'),
          error: failed,
          progress: noop,
          interrupted: noop,
          pause: togglePause,
          silent: noop,
        })
      } catch {
        failed()
      }
    })
    return () => {
      alive = false
      cancelAnimationFrame(r)
      driver.current?.destroy()
      driver.current = null
    }
  }, [entry?.id])
  useEffect(() => {
    driver.current?.redraw()
  }, [mode, pause, motion, photo, rate, action])
  const zoom = (f) => {
    if (noAnimation) resize((x) => Math.max(1, Math.min(4, x * f)))
    else driver.current.zoom(1 / f)
  }
  const reset = () => {
    setIndex(0)
    resize(1)
    driver.current?.preset(0)
  }
  const changeView = (i) => {
    setIndex(i)
    resize(1)
    driver.current?.preset(i)
  }
  const fallback = photo
    ? picture(p)
    : entry && (index && !custom ? media('/wonders/' + entry.id + '-v' + index + '.webp') : entry.photo)
  return (
    <>
      <div className="ns-screen" data-model={entry?.id || p.id} data-status={status}>
        <div className="ns-render" ref={host} style={{ visibility: !photo && ready ? 'visible' : 'hidden' }} />
        {noAnimation &&
          (fallback ? (
            <ZoomImage src={fallback} label={title} scale={scale} zoom={zoom} />
          ) : (
            <div className="ns-illustration" style={{ transform: 'scale(' + scale + ')' }}>
              <Art p={p} large />
            </div>
          ))}
      </div>
      <div className="ns-caption" aria-live="polite">
        <small>{photo ? t('Photograph') + '  /  ' + districtOf(p) : label}</small>
        <h2>{photo ? credit[0] : title}</h2>
      </div>
      <div className="ns-head">
        {entry && credit && (
          <button
            onClick={() => {
              resize(1)
              showPhoto(!photo)
            }}
          >
            {photo ? <Box size={16} /> : <Camera size={16} />}
            {t(photo ? '3D view' : 'Photo')}
          </button>
        )}
        <AudioGuide place={p} scene={custom ? undefined : entry} compact />
        <Icon
          icon={full ? Minimize : Maximize}
          label={t(full ? 'Exit full view' : 'Expand view')}
          onClick={toggleFull}
        />
      </div>
      <div className="ns-tools">
        <Icon icon={Plus} label={t('Zoom in')} onClick={() => zoom(1.22)} />
        <Icon icon={Minus} label={t('Zoom out')} onClick={() => zoom(1 / 1.22)} />
        <Icon icon={RotateCcw} label={t('Reset view')} onClick={reset} />
        {!noAnimation && (
          <Icon
            icon={pause ? Play : Pause}
            label={t(pause ? 'Play animation' : 'Pause animation')}
            onClick={togglePause}
          />
        )}
      </div>
      <div className="ns-base">
        {entry && !photo && (
          <div className="ns-angles">
            {views.slice(0, error ? (custom ? 1 : 3) : 4).map((a, i) => (
              <button key={i} aria-pressed={i === index} onClick={() => changeView(i)}>
                {t(error ? 'View' : a)}
                {error ? ' ' + (i + 1) : ''}
              </button>
            ))}
            {ready && entry.animal && (
              <select
                aria-label={t(entry.id === 'elephant' ? 'Elephant activity' : 'Behaviour')}
                value={action}
                onChange={(e) => {
                  act(e.target.value)
                  stop(false)
                }}
              >
                {optionsFor(entry.id).map((a) => (
                  <option key={a} value={a}>
                    {t(a)}
                  </option>
                ))}
              </select>
            )}
            {ready && entry.g === 2 && (
              <select
                aria-label={t('Water flow')}
                value={rate}
                onChange={(e) => {
                  flow(+e.target.value)
                  stop(false)
                }}
              >
                {[
                  [0.66, 'Light flow'],
                  [1, 'Steady flow'],
                  [1.45, 'Strong flow'],
                ].map(([n, k]) => (
                  <option key={n} value={n}>
                    {t(k)}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
        <div className="ns-actions">
          <div className="ns-hint">
            {photo ? (
              <a href={credit[5]} target="_blank" rel="noreferrer">
                {credit[0]} · {credit[2]} · {credit[3]}
              </a>
            ) : (
              <>
                <Orbit size={16} />
                {t(
                  error
                    ? 'Illustrated views · Drag to pan when zoomed'
                    : status === 'loading'
                      ? 'Loading 3D…'
                      : !entry
                        ? 'Illustration'
                        : custom
                          ? 'Illustrative cascade · Drag to turn'
                          : 'Drag to rotate · Scroll to zoom',
                )}
              </>
            )}
          </div>
          <div className="ns-links">
            {single && !planner && (
              <button aria-label={t('Road map')} onClick={() => patch({ scene: false })}>
                <MapIcon size={15} />
                {t('Road map')}
              </button>
            )}
            {!single && (
              <button title={name(p)} className="ns-primary" onClick={() => open(p)}>
                <MapPin size={16} />
                {entry?.animal
                  ? name(p).split(' · ')[0].replace('National Park entrance', 'National Park')
                  : t('Open place')}
                <ChevronRight size={16} />
              </button>
            )}
            {single && entry && !custom && (
              <button
                title={t('Ceylon Wonders')}
                className="ns-primary"
                onClick={() => go({ page: 'wonders', id: entry.id })}
              >
                {t('Ceylon Wonders')}
                <ArrowUpRight size={15} />
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
export default function NatureStage({ list, single }) {
  const { v, patch } = useAtlas()
  const { t, name, lang } = useText()
  const [full, expand] = useState(false)
  const rail = useRef()
  const models = React.useMemo(
    () => deck(list, single, v.featureType, !!v.q || !!v.sort),
    [list, single, v.featureType, v.q, v.sort],
  )
  const at = Math.max(
    0,
    models.findIndex((x) => x.key === v.study),
  )
  const current = models[at]
  const multi = models.length > 1
  function select(i) {
    patch({ study: models[(i + models.length) % models.length].key })
  }
  useLayoutEffect(() => {
    const btn = rail.current?.querySelector('[aria-pressed="true"]')
    if (btn) rail.current.scrollLeft = btn.offsetLeft - rail.current.clientWidth / 2 + btn.clientWidth / 2
  }, [current?.key])
  useEffect(() => {
    if (!full) return
    function esc(e) {
      if (e.key === 'Escape') {
        e.stopPropagation()
        e.preventDefault()
        expand(false)
      }
    }
    document.addEventListener('keydown', esc, true)
    return () => document.removeEventListener('keydown', esc, true)
  }, [full])
  if (!current)
    return (
      <div className="ns-empty">
        <SearchX size={36} />
        <h2>{t('No matching places')}</h2>
        <button
          onClick={() =>
            patch({
              q: '',
              d: '',
              pr: '',
              collection: '',
              kind: 'All',
              featureType: '',
              access: false,
              duration: '',
              scene: true,
              filters: false,
              study: null,
            })
          }
        >
          {t('Show all destinations')}
        </button>
      </div>
    )
  return (
    <section
      className={'nstage' + (full ? ' is-wide' : '') + (multi ? ' has-rail' : '')}
      aria-label={t('Destination preview')}
    >
      <div className="ns-main">
        <Study
          key={current.key}
          data={current}
          full={full}
          toggleFull={() => expand(!full)}
          single={single}
          planner={v.page === 'plan'}
        />
      </div>
      {multi && (
        <div className="ns-carousel">
          <Icon icon={ChevronLeft} label={t('Previous preview')} onClick={() => select(at - 1)} />
          <div className="ns-rail" ref={rail}>
            {models.map(({ key, p, entry, custom }, i) => (
              <button
                type="button"
                data-study={entry?.id || p.id}
                key={key}
                aria-pressed={i === at}
                onClick={() => select(i)}
              >
                {entry && !custom ? (
                  <img alt="" src={entry.photo} />
                ) : (
                  <span className="thumb">
                    <Art p={p} />
                  </span>
                )}
                <span>{entry && !custom ? entry[lang] || entry.en : name(p)}</span>
              </button>
            ))}
          </div>
          <Icon icon={ChevronRight} label={t('Next preview')} onClick={() => select(at + 1)} />
        </div>
      )}
    </section>
  )
}

import React, { useState, useLayoutEffect, useRef, useMemo, useEffect } from 'react'
import {
  Bookmark,
  ArrowLeft,
  ArrowUpRight,
  Compass,
  ChevronRight,
  ChevronLeft,
  Search,
  SlidersHorizontal,
  Shuffle,
  X,
  Columns2,
  Check,
  Plus,
  Mountain,
  ArrowUp,
  BookOpen,
} from 'lucide-react'
import { useAtlas } from '../atlas/state.js'
import { scenes, groups, byId, filters, moments, filterList, orphanage } from './catalog.js'
import { useWords } from './language.js'
import { Player, Star, Ico } from './Player.jsx'
import './wonders.css'

const prefix = 'pc-wonders-v1:'
function read(key, d) {
  try {
    return JSON.parse(localStorage.getItem(prefix + key)) ?? d
  } catch {
    return d
  }
}
function write(key, val) {
  try {
    localStorage.setItem(prefix + key, JSON.stringify(val))
    return true
  } catch {
    return false
  }
}
const toggle = (list, id) => (list.includes(id) ? list.filter((i) => i !== id) : [...list, id])
const categories = groups.map((_, n) => n)
const cover = [
  'nine-arch',
  'sri-pada',
  'dunhinda',
  'elephant',
  'leopard',
  'knuckles',
  'dehiwala',
  'mirissa',
  'pekoe-trail',
  'minneriya',
  'madu-ganga',
  'hakgala',
  'sigiriya',
  'turtle',
]
const sorted = (k) => [...new Set(scenes.map((o) => o[k]).filter(Boolean))].sort()
const opts = {
  cats: categories.slice(1),
  district: sorted('district'),
  home: sorted('home'),
  effort: [...sorted('effort'), 'Unknown'],
  duration: [30, 60, 120],
  setting: sorted('setting'),
  access: [...sorted('access')],
  moments: moments.map((_, i) => i),
}
const labels = {
  cats: 'Category',
  district: 'District',
  home: 'Habitat',
  setting: 'Setting',
  effort: 'Walking effort',
  duration: 'Visit time',
  access: 'Access',
  moments: 'Find a moment',
}
const option = (l, k, v) =>
  k === 'duration'
    ? l('Up to') + ' ' + v + ' min'
    : l(k === 'cats' ? groups[v] : k === 'moments' ? moments[v] : v)
const relation = {
  dehiwala: ['turtle', 'crocodile', 'peafowl'],
  pinnawala: ['junglefowl', 'spotted-deer', 'macaque'],
  ridiyagama: ['sambar', 'peafowl', 'crocodile'],
  elephant: ['udawalawe', 'minneriya'],
  udawalawe: ['elephant'],
  minneriya: ['elephant'],
  leopard: ['yala'],
  yala: ['leopard'],
}
function Dialog({ close, title, children, extra = '' }) {
  const d = useRef(),
    { l } = useWords()
  useLayoutEffect(() => {
    let el = d.current
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={d}
      aria-label={title}
      className={'cw-modal ' + extra}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === d.current) close()
      }}
    >
      <div>
        <div className="cw-bar">
          <h2>{title}</h2>
          <Ico label={l('Close')} icon={X} onClick={close} />
        </div>
        {children}
      </div>
    </dialog>
  )
}
function Facets({ f, set, reset }) {
  const { l } = useWords()
  const candidates = scenes.filter((o) => !f.cats.length || f.cats.some((c) => o.tags.includes(c)))
  const animals = candidates.some((o) => o.animal),
    places = candidates.some((o) => !o.animal)
  return (
    <div className="cw-facets">
      <div className="cw-fhead">
        <b>
          <SlidersHorizontal size={17} />
          {l('Filters')}
        </b>
        <button onClick={reset}>{l('Clear all')}</button>
      </div>
      {Object.keys(labels).map((k) => {
        if (
          !f[k].length &&
          ((k === 'home' && !animals) || (['district', 'duration', 'effort', 'access'].includes(k) && !places))
        )
          return null
        return (
          <details key={k} open={k === 'cats' || k === 'district' || f[k].length > 0 || undefined}>
            <summary>
              {l(labels[k])}
              {f[k].length > 0 && <em>{f[k].length}</em>}
            </summary>
            <div>
              {opts[k].map((v) => (
                <label key={v}>
                  <input type="checkbox" checked={f[k].includes(v)} onChange={() => set(k, v)} />
                  <span>{option(l, k, v)}</span>
                </label>
              ))}
            </div>
          </details>
        )
      })}
    </div>
  )
}
function Facts({ p }) {
  const { l } = useWords()
  const lines = p.animal
    ? [
        [l('Habitat'), l(p.home)],
        [l('Species'), p.en],
      ]
    : [
        [l('District'), p.district],
        [l('Visit time'), p.time ? '≈ ' + p.time + ' min' : l('Unknown')],
        [l('Walking effort'), l(p.effort || 'Unknown')],
        [l('Access'), l(p.access)],
      ]
  return (
    <dl className="cw-facts">
      {lines.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}
function Details({ p, open, close, add, selected }) {
  const { l, name } = useWords()
  return (
    <div className="cw-notes">
      <div className="cw-bar">
        <h2>{l('Field notes')}</h2>
        <div className="cw-actions">
          <button className="cw-outline" onClick={() => add(p)}>
            <Columns2 size={16} />
            {l('Compare')}
            {selected.includes(p.id) && ' ✓'}
          </button>
          {close && <Ico label={l('Close')} icon={X} onClick={close} />}
        </div>
      </div>
      <div className="cw-notegrid">
        <div>
          <small>{p.animal ? l('Illustrated habitat') : l('Artistic reconstruction')}</small>
          <h3>{name(p)}</h3>
          <ol>
            {p.points.map((txt, i) => (
              <li key={i}>
                <span>{i + 1}</span>
                {txt}
              </li>
            ))}
          </ol>
        </div>
        <div>
          <Facts p={p} />
          <p lang="en">
            {p.animal
              ? 'Wildlife scenes illustrate behaviour. Sightings vary.'
              : p.g === 1
                ? 'Sri Pada is a sacred mountain. The dawn light and shadow are simulated. Check local guidance before visiting.'
                : p.g === 6
                  ? 'Educational layout. Check with the facility for current exhibits.'
                  : p.g === 8
                    ? 'This virtual walk is an illustration. Check local access before setting out.'
                    : 'Visit times are atlas estimates. Confirm conditions and access before travelling.'}
          </p>
          <a className="cw-source" href={p.source} target="_blank" rel="noreferrer">
            {l('Sources')} · {new URL(p.source).hostname.replace('www.', '')} <ArrowUpRight size={14} />
          </a>
          <small className="cw-reviewed">{l('Reference review')} · 2026-12-27</small>
        </div>
      </div>
      {relation[p.id] && (
        <div className="cw-rel">
          <h3>{p.g === 6 ? l('Habitat') : p.animal ? l('Where to observe') : l('Wildlife')}</h3>
          {p.g === 6 ? (
            <p>Explore three habitat studies independently of the current zoo collection.</p>
          ) : (
            <b>{l('Wild habitat')}</b>
          )}
          <div className="cw-grid">
            {relation[p.id].map((id) => (
              <button className="cw-related" key={id} onClick={() => open(byId[id])}>
                <img src={byId[id].photo} alt="" />
                <span>{name(byId[id])}</span>
                <ChevronRight size={16} />
              </button>
            ))}
          </div>
          {p.g === 3 && (
            <>
              <b>{l('Managed care')}</b>
              <p>
                Pinnawala Elephant Orphanage cares for elephants under human supervision. It is a separate
                facility from Pinnawala Zoo.
              </p>
              <a className="cw-source" href={orphanage} target="_blank" rel="noreferrer">
                Pinnawala Elephant Orphanage <ArrowUpRight size={15} />
              </a>
            </>
          )}
        </div>
      )}
    </div>
  )
}
class Guard extends React.Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <div className="cw-page">
        <div className="cw-inner">
          <h2>Wonders could not open.</h2>
          <button className="cw-outline" onClick={this.props.back}>
            Go back
          </button>
        </div>
      </div>
    ) : (
      this.props.children
    )
  }
}
export default function Wonders({ covered }) {
  const a = useAtlas()
  return (
    <Guard back={a.back}>
      <Collection covered={covered} />
    </Guard>
  )
}
const session = { stars: null, last: null }
function Collection({ covered }) {
  const a = useAtlas(),
    { name, l } = useWords(),
    mem = a.memory.wonders || {},
    detail = !!a.v.id && Object.hasOwn(byId, a.v.id)
  const [active, feature] = useState(detail ? a.v.id : mem.active || 'sri-pada'),
    p = byId[active] || scenes[0]
  const [cache, remember] = useState(mem.cache || {}),
    [f, change] = useState(mem.filters || filters),
    [tab, choose] = useState(mem.tab || 0)
  const [pick, pair] = useState(mem.pair || []),
    [popup, pop] = useState(''),
    [notes, explain] = useState(false),
    [storage, ok] = useState(true)
  const [saved, save] = useState(() => {
    const v = session.stars || read('stars', [])
    return Array.isArray(v) ? v.filter((id) => Object.hasOwn(byId, id)) : []
  })
  const root = useRef(),
    strip = useRef(),
    gallery = useRef(),
    note = useRef()
  const [last] = useState(() => session.last || read('last', ''))
  const list = useMemo(() => filterList(f, saved), [f, saved])
  const tokens = Object.keys(labels).flatMap((k) => f[k].map((v) => [k, v]))
  const preset = {
    active,
    cache,
    tab,
    filters: f,
    pair: pick,
    scroll: root.current?.scrollTop || 0,
    left: strip.current?.scrollLeft || 0,
  }
  a.view.current.wonders = preset
  useLayoutEffect(() => {
    if (root.current) root.current.scrollTop = mem.scroll || 0
    if (strip.current) strip.current.scrollLeft = mem.left || 0
    if (a.v.id && !detail) a.go('wonders', true)
  }, [])
  useEffect(() => {
    if (detail || active !== 'sri-pada') {
      session.last = active
      ok(write('last', active))
    }
  }, [active, detail])
  function fav(id) {
    const v = toggle(saved, id)
    session.stars = v
    save(v)
    ok(write('stars', v))
  }
  function go(el) {
    if (el && root.current)
      root.current.scrollTo({
        top:
          el.getBoundingClientRect().top -
          root.current.getBoundingClientRect().top +
          root.current.scrollTop -
          14,
        behavior: a.motion ? 'smooth' : 'instant',
      })
  }
  function open(item) {
    if (!item) return
    savePlace()
    pop('')
    a.go({ page: 'wonders', id: item.id }, detail)
  }
  function category(i) {
    if (tab === i && !f.saved && i !== 0) {
      feature(list.find((o) => o.id === cover[i])?.id || list[0]?.id || cover[i])
      root.current.scrollTo({ top: 0 })
      return
    }
    if (detail) {
      a.returnToWonders(pick)
      return
    }
    remember({ ...cache, [tab]: f })
    choose(i)
    const next = cache[i] || { ...filters, cats: i ? [i] : [] }
    change(next)
    const match = filterList(next, saved),
      featured = i ? cover[i] : 'sri-pada'
    feature(match.find((x) => x.id === featured)?.id || match[0]?.id || featured)
    explain(false)
    root.current.scrollTo({ top: 0, behavior: a.motion ? 'smooth' : 'instant' })
  }
  function set(k, v) {
    const next = { ...f, [k]: toggle(f[k], v) }
    change(next)
    let arr = filterList(next, saved)
    if (arr.length && !arr.includes(p)) feature(arr[0].id)
  }
  function reset() {
    change(filters)
    choose(0)
    remember({})
  }
  function favorites() {
    if (detail) {
      a.back()
      return
    }
    change(f.saved ? filters : { ...filters, saved: true })
    choose(0)
    if (!f.saved && saved.length) feature(saved[0])
    go(gallery.current)
  }
  function surprise() {
    let arr = list.filter((o) => o.id !== active)
    const target = arr.length ? arr[Math.floor(Math.random() * arr.length)] : list[0]
    if (target) open(target)
  }
  function add(x) {
    let next = toggle(pick, x.id)
    if (next.length > 2) next = [pick[0], x.id]
    if (next.length === 2 && byId[next[0]].animal !== x.animal) next = [x.id]
    pair(next)
    if (next.length === 2) pop('compare')
    else if (detail && next.length) {
      pop('')
      a.returnToWonders(next)
    } else if (notes) {
      explain(false)
      go(gallery.current)
    }
  }
  useEffect(() => {
    if (a.v.pair) pair(a.v.pair)
  }, [])
  function showNotes(observe) {
    explain(true)
    requestAnimationFrame(() =>
      go(observe === true ? note.current?.querySelector('.cw-rel') || note.current : note.current),
    )
  }
  const common = { saved, toggle: fav },
    facets = { f, set, reset }
  const savePlace = () => {
    preset.scroll = root.current?.scrollTop || 0
    preset.left = strip.current?.scrollLeft || 0
  }
  const showList = () => go(gallery.current)
  return (
    <section className="cw-page" ref={root} aria-label="Ceylon Wonders" onScroll={savePlace}>
      <div className="cw-inner">
        <div className="cw-bar cw-title">
          <div>
            {detail ? (
              <button className="cw-link" onClick={() => a.returnToWonders(pick)}>
                <ArrowLeft size={18} />
                {l('Back to gallery')}
              </button>
            ) : (
              <>
                <Compass size={24} />
                <h2>{l('Ceylon Wonders')}</h2>
              </>
            )}
          </div>
          <div>
            {!detail && last && last !== active && Object.hasOwn(byId, last) && (
              <button className="cw-link cw-resume" onClick={() => open(byId[last])}>
                {l('Resume')} · {name(byId[last])}
              </button>
            )}
            <button className="cw-link" onClick={() => (detail ? open(scenes[0]) : category(1))}>
              <Mountain size={17} /> {l('Sri Pada')}
            </button>
            {detail ? (
              <Star p={p} {...common} />
            ) : (
              <button className="cw-outline" aria-pressed={f.saved} onClick={favorites}>
                <Bookmark size={16} />
                {l('My Wonders')} <b>{saved.length}</b>
              </button>
            )}
          </div>
        </div>
        <Player
          key={p.id}
          {...{ p, detail, open, covered: !!popup || covered, all: showList, notes: showNotes, ...common }}
        />
        {(detail || notes) && (
          <div ref={note}>
            <Details {...{ p, open, add, selected: pick }} close={detail ? null : () => explain(false)} />
          </div>
        )}
        {!detail && (
          <>
            <div className="cw-railwrap">
              <Ico
                label={l('Previous categories')}
                icon={ChevronLeft}
                onClick={() =>
                  strip.current.scrollBy({
                    left: -0.75 * strip.current.clientWidth,
                    behavior: a.motion ? 'smooth' : 'instant',
                  })
                }
              />
              <div className="cw-rail" ref={strip} onScroll={savePlace}>
                {groups.map((key, i) => (
                  <button
                    key={key}
                    aria-pressed={!f.saved && tab === i}
                    aria-label={l(key)}
                    onClick={() => category(i)}
                  >
                    <img src={byId[cover[i]].photo} alt="" />
                    <span>{l(key)}</span>
                  </button>
                ))}
              </div>
              <Ico
                label={l('More categories')}
                icon={ChevronRight}
                onClick={() =>
                  strip.current.scrollBy({
                    left: 0.75 * strip.current.clientWidth,
                    behavior: a.motion ? 'smooth' : 'instant',
                  })
                }
              />
            </div>
            <div ref={gallery} className="cw-gallery">
              <div className="cw-bar cw-gallerytop">
                <h2>
                  {f.saved ? l('My Wonders') : tab ? l(groups[tab]) : l('All scenes')} <sup>{list.length}</sup>
                </h2>
                <div>
                  <label className="cw-search">
                    <Search size={18} />
                    <input
                      aria-label={l('Search places, animals or districts')}
                      placeholder={l('Search places, animals or districts')}
                      value={f.q}
                      onChange={(e) => change({ ...f, q: e.target.value })}
                    />
                    {f.q && (
                      <button aria-label={l('Clear all')} onClick={() => change({ ...f, q: '' })}>
                        <X size={16} />
                      </button>
                    )}
                  </label>
                  <button className="cw-outline cw-mobile-filter" onClick={() => pop('filter')}>
                    <SlidersHorizontal size={17} />
                    {l('Filters')} {tokens.length || ''}
                  </button>
                  <button className="cw-outline" disabled={!list.length} onClick={surprise}>
                    <Shuffle size={16} />
                    {l('Surprise me')}
                  </button>
                </div>
              </div>
              <div className="cw-moments">
                <strong>{l('Find a moment')}</strong>
                {moments.map((m, i) => (
                  <button
                    key={m}
                    aria-pressed={f.moments.includes(i)}
                    onClick={() => {
                      const next = { ...filters, moments: toggle(f.moments, i) }
                      change(next)
                      choose(0)
                      feature(filterList(next)[0]?.id || 'sri-pada')
                    }}
                  >
                    {l(m)}
                  </button>
                ))}
              </div>
              <div className="cw-browser">
                <aside>
                  <Facets {...facets} />
                </aside>
                <div>
                  {(tokens.length > 0 || f.saved) && (
                    <div className="cw-chips">
                      {tokens.map(([k, v]) => (
                        <button key={k + v} onClick={() => set(k, v)}>
                          {option(l, k, v)} <X size={13} />
                        </button>
                      ))}
                      <button onClick={reset}>{l('Clear all')}</button>
                    </div>
                  )}
                  {pick.length > 0 && (
                    <div className="cw-comparing">
                      <span>
                        <Columns2 size={16} />
                        {pick.map((id) => name(byId[id])).join('  /  ')}
                      </span>
                      <button onClick={() => (pick.length === 2 ? pop('compare') : pair([]))}>
                        {l(pick.length === 2 ? 'Compare' : 'Remove')} · {pick.length}/2
                      </button>
                      <Ico icon={X} label={l('Clear all')} onClick={() => pair([])} />
                    </div>
                  )}
                  {!storage && (
                    <p role="status">Storage is unavailable. Favourites will last for this session.</p>
                  )}
                  {list.length === 0 ? (
                    <div className="cw-none">
                      <BookOpen size={30} />
                      <h3>{l('No scenes found')}</h3>
                      <button className="cw-primary" onClick={reset}>
                        {l('Explore all')}
                      </button>
                    </div>
                  ) : (
                    <div className="cw-grid">
                      {list.map((x) => (
                        <article className="cw-card" key={x.id} data-scene={x.id}>
                          <button className="cw-open" onClick={() => open(x)} aria-label={name(x)}>
                            <img loading="lazy" src={x.photo} alt="" />
                            <small>
                              {l(groups[x.g])} · {x.district || l(x.home)}
                            </small>
                            <h3>{name(x)}</h3>
                            <p>{x.story}</p>
                            {(f.duration.length > 0 ||
                              f.effort.length > 0 ||
                              f.setting.length > 0 ||
                              f.moments.length > 0 ||
                              f.access.length > 0) && (
                              <small className="cw-reason">
                                {[
                                  f.duration.length && x.time ? '≈ ' + x.time + ' min' : '',
                                  f.effort.length ? l(x.effort || 'Unknown') : '',
                                  f.setting.length ? l(x.setting) : '',
                                  f.access.length ? l(x.access) : '',
                                  ...f.moments
                                    .filter((i) => x.experiences.includes(i))
                                    .map((i) => l(moments[i])),
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </small>
                            )}
                          </button>
                          <Star p={x} {...common} />
                          <div>
                            <button
                              className="cw-link"
                              aria-pressed={pick.includes(x.id)}
                              onClick={() => add(x)}
                            >
                              {pick.includes(x.id) ? <Check size={16} /> : <Plus size={16} />}
                              {l('Compare')}
                            </button>
                            <button className="cw-link" onClick={() => open(x)}>
                              {l('View in 3D')}
                              <ArrowUpRight size={16} />
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="cw-bar cw-foot">
                <span>© Pocket Ceylon · 3D illustrations · © OpenStreetMap contributors</span>
                <button onClick={() => root.current.scrollTo({ top: 0 })}>
                  <ArrowUp size={18} /> {l('Ceylon Wonders')}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {popup === 'filter' && (
        <Dialog extra="cw-sheet" title={l('Filters')} close={() => pop('')}>
          <Facets {...facets} />
          <button className="cw-primary" onClick={() => pop('')}>
            {l('Show results')} · {list.length}
          </button>
        </Dialog>
      )}
      {popup === 'compare' && (
        <Dialog title={l('Compare')} close={() => pop('')}>
          <div className="cw-duo">
            {pick.map((id) => {
              let item = byId[id]
              return (
                <div key={id}>
                  <img src={item.photo} alt="" />
                  <h3>{name(item)}</h3>
                  <p>{item.story}</p>
                  <Facts p={item} />
                  <button className="cw-primary" onClick={() => open(item)}>
                    {l('View in 3D')}
                    <ArrowUpRight size={16} />
                  </button>
                </div>
              )
            })}
          </div>
        </Dialog>
      )}
    </section>
  )
}

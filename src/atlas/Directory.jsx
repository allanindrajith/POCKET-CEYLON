import { inCollection, discoveryOrder } from './discovery.js'
import React, {
  useState,
  useRef,
  useMemo,
  useEffect,
  useLayoutEffect,
  Suspense,
  lazy,
  useDeferredValue,
} from 'react'
import { createPortal } from 'react-dom'
import {
  Car,
  Footprints,
  MapPin,
  MapPinPlus,
  Search,
  Navigation,
  Flag,
  Compass,
  Map as MapIcon,
  List,
  ChevronRight,
  X,
  Check,
  Utensils,
  Bed,
  Bus,
  ShoppingBag,
  Trees,
  Landmark,
  Waves,
  Building,
  Church,
  Milestone,
  Plus,
  Mountain,
} from 'lucide-react'
import { useAtlas } from './state.js'
import { useText } from './i18n.js'
import {
  get,
  sights,
  atlasPoints,
  find,
  hasRoad,
  address,
  point,
  validPoint,
  travel,
  closestTown,
  districtOf,
  provinceOf,
  districts,
  categoryFor,
  parseCoordinates,
  picture,
  categories,
  areas,
} from './catalog.js'
import { calculate } from './service.js'
import { localAddresses, matches } from './locations.js'
import './directory.css'

const MapView = lazy(() => import('./MapView.jsx'))
const typeIcons = {
  Sights: Compass,
  Areas: MapIcon,
  Transport: Bus,
  Towns: Building,
  Food: Utensils,
  Stays: Bed,
  Shopping: ShoppingBag,
  'Road stops': Milestone,
  Coast: Waves,
  Nature: Trees,
  Heritage: Landmark,
  Culture: Church,
  City: Building,
  Peak: Mountain,
}
const modes = [
  'All',
  'Sights',
  'Areas',
  'Towns',
  'Transport',
  'Food',
  'Stays',
  'Road stops',
  'Shopping',
  'Other',
  'Saved',
]
const themes = categories.slice(1)
const variations = [
  'Beach',
  'Waterfall',
  'Peak',
  'Viewpoint',
  'Museum',
  'Park',
  'Market',
  'Fort',
  'Lighthouse',
  'Garden',
  'Wildlife',
]
const count = (n) => n.toLocaleString('en-US')
const totals = Object.fromEntries(
  districts.map((d) => [d, [atlasPoints, sights].map((ps) => ps.filter((p) => districtOf(p) === d).length)]),
)
const labelFor = {
  from: 'Start here',
  to: 'Go here',
  stop: 'Add stop',
  via: 'Via town',
  explore: 'Open guide',
}
const roleName = { from: 'From', to: 'To', stop: 'Add stop', via: 'Via town', explore: 'Explore nearby' }
const distance = (p, c) =>
  travel(p, c) < 1000 ? Math.round(travel(p, c)) + ' m' : (travel(p, c) / 1000).toFixed(1) + ' km'
const addressLine = (p) =>
  p.custom || p.streetRef
    ? address(p)
    : [p.kind || p.town || p.count + ' places', p.area && areas[p.area].name, districtOf(p) + ' District']
        .filter(Boolean)
        .join(' · ')
function LocationIcon({ p }) {
  const Icon = typeIcons[p.kind] || typeIcons[p.group] || typeIcons[categoryFor(p)] || MapPin
  const [failed, set] = useState(false)
  return (
    <span className={'locThumb tone' + (p.group || categoryFor(p))}>
      {picture(p) && !failed ? (
        <img loading="lazy" src={picture(p)} alt="" onError={() => set(true)} />
      ) : (
        <Icon size={21} />
      )}
    </span>
  )
}
export function DirectoryButton({
  compact,
  explore = false,
  district = '',
  query = '',
  nearby,
  which,
  children,
}) {
  const a = useAtlas(),
    { t } = useText(),
    [show, set] = useState(false)
  return (
    <>
      <button
        type="button"
        className={'directoryButton' + (compact ? ' nearButton' : '')}
        onClick={() => set(true)}
      >
        <span>
          <Compass size={22} />
        </span>
        <span>
          <b>{children || t(explore ? 'Explore nearby' : 'Browse 25 districts')}</b>
          <small>
            {count(explore ? sights.length : atlasPoints.length)}{' '}
            {t(explore ? 'mapped sights' : 'trip locations')} · {t('List & map')}
          </small>
        </span>
        <ChevronRight size={18} />
      </button>
      {show && (
        <Directory
          which={explore ? 'explore' : which || (!a.t.from ? 'from' : !a.t.to ? 'to' : 'stop')}
          district={district}
          initial={query}
          nearby={nearby}
          close={() => set(false)}
        />
      )}
    </>
  )
}
export function Directory({
  which,
  initial = '',
  close,
  choose,
  district = '',
  nearby = null,
  startDrop = false,
  origin = null,
}) {
  const a = useAtlas(),
    { t, name } = useText(),
    r = a.t
  const [role, setRole] = useState(which),
    explore = role === 'explore',
    isVia = role === 'via'
  const [query, input] = useState(initial),
    q = useDeferredValue(query.trim())
  const [d, setDistrict] = useState(district),
    [kind, setKind] = useState(explore || nearby ? 'Sights' : 'All')
  const [connected, filterRoad] = useState(false),
    [radius, setRadius] = useState(10),
    [centre, setCentre] = useState(nearby)
  const [accept, approve] = useState(false),
    [reveal, setReveal] = useState(false)
  const [pin, choosePin] = useState(null),
    [drop, dropping] = useState(startDrop),
    [zoom, inspect] = useState(origin)
  const [limit, page] = useState(36),
    [full, expand] = useState(startDrop)
  const dialog = useRef(),
    list = useRef(),
    camera = useRef(),
    search = useRef()
  const [roads, index] = useState(null),
    [manualError, warn] = useState(''),
    [link, setLink] = useState(null)
  useEffect(() => {
    approve(false)
    setReveal(false)
  }, [pin?.id])
  const walk = r.walk,
    viaPin = pin?.streetRef || pin?.custom
  useLayoutEffect(() => {
    const modal = dialog.current,
      prev = document.activeElement
    modal.showModal()
    const esc = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        close()
      }
    }
    window.addEventListener('keydown', esc, true)
    return () => {
      window.removeEventListener('keydown', esc, true)
      modal.close()
      prev?.focus?.({ preventScroll: true })
    }
  }, [])
  useEffect(() => {
    let active = true
    if (!explore)
      localAddresses()
        .then((arr) => {
          if (active) index(arr)
        })
        .catch(() => {})
    return () => {
      active = false
    }
  }, [])
  useEffect(() => {
    let active = true
    setLink(null)
    if (viaPin)
      calculate('approach', { p: pin, walk })
        .then((data) => {
          if (active) setLink({ ...data, id: pin.id })
        })
        .catch(() => {
          if (active) setLink({ id: pin.id, error: true })
        })
    return () => {
      active = false
    }
  }, [pin?.id, walk])
  function clean() {
    warn('')
    choosePin(null)
    inspect(null)
    dropping(false)
  }
  function around(p, select = false) {
    warn('')
    setCentre(p)
    setDistrict('')
    setKind('Sights')
    input('')
    filterRoad(false)
    choosePin(select ? p : null)
    inspect(select ? p : null)
    dropping(false)
    expand(false)
  }
  function put(x, y) {
    const p = point(x, y)
    if (!validPoint(p)) return warn(t('Choose a point in Sri Lanka'))
    around(p, true)
  }
  function pick(p, focus = true) {
    if (p.custom || p.streetRef) {
      around(p, true)
      return
    }

    warn('')
    choosePin(p)
    inspect(focus ? p : null)
    dropping(false)
    if (!focus) {
      expand(false)
      const i = results.findIndex((item) => item.id === p.id)
      if (i >= 0) {
        page((n) => Math.max(n, Math.min(320, i + 1)))
        if (i >= 320) {
          inspect(p)
          list.current.scrollTop = 0
          return
        }
        requestAnimationFrame(() =>
          list.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' }),
        )
      }
    }
  }
  const pasted = parseCoordinates(q)
  const routeStops = useMemo(
    () => new Map((a.routeState.list || []).map((s) => [s.id, s])),
    [a.routeState.list],
  )
  const results = useMemo(() => {
    if (pasted) return [pasted]
    const filter = (p) => {
      if (
        (explore && !p.kind) ||
        (d && districtOf(p) !== d) ||
        (connected && !hasRoad(p, walk)) ||
        (centre && travel(p, centre) > radius * 1000)
      )
        return false
      if (kind === 'Highlights' || kind === 'New guides' || kind === 'Island finds')
        return inCollection(p, kind)
      if (kind === 'Saved') return a.book.includes(p.id)
      if (kind === 'Along the way') return routeStops.has(p.id)
      return kind === 'All' || kind === categoryFor(p) || kind === p.group || kind === p.kind
    }
    const arr = find(q, !explore, Infinity, filter)
    if (q.length >= 3 && roads && kind === 'All' && !d && !connected && !explore) {
      const addr = matches(q, roads, Infinity).filter((p) => !centre || travel(p, centre) <= radius * 1000)
      arr.splice(Math.min(6, arr.length), 0, ...addr)
    }
    if (kind === 'Along the way') arr.sort((p, b) => routeStops.get(p.id).along - routeStops.get(b.id).along)
    else if (centre) arr.sort((p, b) => travel(p, centre) - travel(b, centre))
    else if (!q) discoveryOrder(arr, kind)
    return arr
  }, [q, centre, d, kind, radius, roads, walk, connected, explore, a.book, routeStops])
  useLayoutEffect(() => {
    page(36)
    if (list.current) list.current.scrollTop = 0
  }, [q, centre, d, kind, radius, connected])
  const nearbyTown = useMemo(() => (pin?.custom ? closestTown(pin) : null), [pin])
  const modeName = walk ? 'Walking' : 'Driving'
  const checked = link?.id === pin?.id ? link : null
  const noRoad = pin && (viaPin ? checked && !checked.match : !hasRoad(pin, walk))
  const checkRoad = pin?.custom && checked?.ambiguous
  const unknown = viaPin && !checked
  const markers = useMemo(
    () => (centre ? [centre, ...results.filter((p) => p.id !== centre.id)] : results),
    [centre, results],
  )
  const focus = zoom ? [zoom] : centre ? [centre, ...results] : results
  const shown =
    pin && results.indexOf(pin) >= limit ? [pin, ...results.slice(0, limit)] : results.slice(0, limit)
  const same = pin && ((role === 'from' && pin.id === r.to) || (role === 'to' && pin.id === r.from))
  function commit() {
    if (!pin) return
    if (checkRoad && !accept) return
    if (explore) {
      if (pin.kind) {
        close()
        a.open(pin)
      } else around(pin)
      return
    }
    if ((noRoad && viaPin) || unknown || same) return
    close()
    if (choose && which === role) choose(pin)
    else if (role === 'stop') a.add(pin.id, routeStops.get(pin.id))
    else a.endpoint(role, pin)
  }
  function changeKind(k) {
    clean()
    if (k === 'from-location' || k === 'to-location') {
      around(get(k === 'from-location' ? r.from : r.to))
      return
    }
    if (k === 'Along the way') {
      input('')
      setCentre(null)
      setDistrict('')
    }
    setKind(k)
  }
  function reset() {
    clean()
    setCentre(null)
    setDistrict('')
    setKind(explore ? 'Sights' : 'All')
    input('')
    filterRoad(false)
    expand(false)
  }
  function dropMode() {
    const val = !drop
    dropping(val)
    expand(val)
    warn('')
    if (val) {
      choosePin(null)
    }
  }
  return createPortal(
    <dialog
      className={'directory ' + (full ? 'bigMap ' : '') + (pin ? 'isPicked ' : '')}
      ref={dialog}
      aria-labelledby="dirTitle"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div className="directoryLayout">
        <div className="directoryTop">
          <div>
            <span className="dirKicker">Pocket Ceylon · {t('Offline atlas')}</span>
            <h2 id="dirTitle">{t(explore ? 'Explore nearby' : 'Choose a location')}</h2>
          </div>
          <button className="dirIcon closeDir" aria-label="Close location picker" onClick={close}>
            <X size={21} />
          </button>
        </div>
        <section className="directoryControls">
          {!explore && !isVia && (
            <div className="dirRoles">
              {['from', 'to', 'stop'].map((key) => (
                <button key={key} aria-pressed={role === key} onClick={() => setRole(key)}>
                  {key === 'from' ? <Flag /> : key === 'stop' ? <Plus /> : <MapPin />}
                  {t(roleName[key])}
                </button>
              ))}
            </div>
          )}
          <div className="dirQuery">
            <Search size={17} />
            <input
              aria-label="Search all locations"
              ref={search}
              value={query}
              placeholder={t('Place, district or lat, lon')}
              onFocus={() => expand(false)}
              onChange={(e) => {
                clean()
                input(e.target.value)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && results.length && q === query.trim()) {
                  e.preventDefault()
                  pick(results[0])
                  search.current.blur()
                }
              }}
            />
            {query && (
              <button
                aria-label="Clear search"
                onClick={() => {
                  clean()
                  input('')
                  search.current.focus()
                }}
              >
                <X size={16} />
              </button>
            )}
          </div>
          <div className="dirFilters">
            <select
              aria-label="Filter by district"
              value={d}
              onChange={(e) => {
                clean()
                setDistrict(e.target.value)
                setCentre(null)
                expand(false)
              }}
            >
              <option value="">{t('All districts')}</option>
              {districts.map((key) => (
                <option key={key} value={key}>
                  {key} · {totals[key][+explore]}
                </option>
              ))}
            </select>
            <select aria-label="Filter by type" value={kind} onChange={(e) => changeKind(e.target.value)}>
              {[...(explore ? ['Sights', 'Saved'] : modes), 'Highlights', 'New guides', 'Island finds'].map(
                (k) => (
                  <option key={k} value={k}>
                    {t(k)}
                  </option>
                ),
              )}
              {(r.from || r.to) && (
                <optgroup label={t('My route')}>
                  {r.from && (
                    <option value="from-location">
                      {t('Near')} {name(get(r.from))} · {t('From')}
                    </option>
                  )}
                  {r.to && (
                    <option value="to-location">
                      {t('Near')} {name(get(r.to))} · {t('To')}
                    </option>
                  )}
                  {routeStops.size > 0 && <option value="Along the way">{t('Along the way')}</option>}
                </optgroup>
              )}
              <optgroup label={t('Sights')}>
                {[...themes, ...variations].map((k) => (
                  <option key={k} value={k}>
                    {t(k)}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>
          {centre && (
            <div className="nearFilter">
              <Navigation size={13} />
              <b>
                {t('Near')} {name(centre)}
              </b>
              <select
                aria-label="Radius"
                value={radius}
                onChange={(e) => {
                  inspect(null)
                  setRadius(+e.target.value)
                }}
              >
                {[1, 3, 5, 10, 25, 50, 100].map((n) => (
                  <option key={n} value={n}>
                    {n} km
                  </option>
                ))}
              </select>
              <button aria-label="Remove radius" onClick={reset}>
                <X size={15} />
              </button>
            </div>
          )}
          <div className="dirMeta">
            <span aria-live="polite">
              {count(results.length)} {t('results')}
            </span>
            <button
              aria-pressed={connected}
              onClick={() => {
                clean()
                filterRoad(!connected)
              }}
            >
              {walk ? <Footprints size={14} /> : <Car size={14} />}
              {t('Road match')} {connected ? <Check size={14} /> : <span className="toggleCircle" />}
            </button>
            <button onClick={reset}>{t('Reset')}</button>
          </div>
        </section>
        <div className="dirMap">
          <Suspense fallback={<span className="waitmap">{t('Loading map')}</span>}>
            <MapView
              planner={a.v.page === 'plan'}
              focus={focus}
              detail={!!zoom}
              focusKey={[zoom?.id, d, kind, q, radius, centre?.id, connected].join('|')}
              markers={markers}
              selected={pin?.id || centre?.id}
              onPick={(p) => pick(p, false)}
              boundaries={!centre && !q && markers.length > 40}
              district={d}
              onDistrict={(value) => {
                clean()
                setDistrict(value)
                setCentre(null)
                expand(false)
              }}
              dark={a.mode === 2}
              dropping={drop}
              onDrop={put}
              onView={(v) => {
                camera.current = v
              }}
              approach={viaPin ? checked?.match : null}
            />
          </Suspense>
          <div className="dirTools">
            <button
              aria-pressed={drop}
              onClick={() => {
                if (pin && !drop) inspect(pin)
                dropMode()
              }}
            >
              <MapPinPlus />
              {t(drop ? 'Cancel' : pin && !viaPin ? 'Pin nearby' : 'Place pin')}
            </button>
            <button className="mapToggle" aria-label="Toggle larger map" onClick={() => expand(!full)}>
              {full ? <List /> : <MapIcon />}
            </button>
          </div>
          {drop ? (
            <>
              <span className="crosshair" aria-hidden="true">
                ⌖
              </span>
              <div className="pinHint" role="status">
                {manualError || (
                  <button onClick={() => camera.current && put(camera.current.x, camera.current.y)}>
                    {t('Use map centre')}
                  </button>
                )}
              </div>
            </>
          ) : (
            <button
              className="centreAt"
              onClick={() => {
                const v = camera.current
                if (v) {
                  const p = point(v.x, v.y, t('Map centre'))
                  if (validPoint(p)) around(p)
                  else warn(t('Choose a point in Sri Lanka'))
                }
              }}
            >
              <Search size={14} />
              {manualError || t('Search this area')}
            </button>
          )}
        </div>
        <div
          className="directoryList"
          ref={list}
          aria-label="Location results"
          onScroll={(e) => {
            const el = e.currentTarget
            if (el.scrollTop + el.clientHeight >= el.scrollHeight - 150 && limit < results.length)
              page(limit + 32)
          }}
        >
          <>
            {d && !q && (
              <div className="dirSection">
                <span>
                  {provinceOf[d]} · {d}
                </span>
                <small>
                  {totals[d][1]} {t('mapped sights')}
                </small>
              </div>
            )}
            {!d && !q && !centre && kind !== 'Along the way' && (
              <div className="dirSection">
                <span>{t('All districts')}</span>
                <small>{t('Select a pin or place')}</small>
              </div>
            )}
            {kind === 'Along the way' && (
              <div className="dirSection">
                <span>{t('Along the way')}</span>
                <small>{t('In travel order')}</small>
              </div>
            )}
            {centre && (
              <div className="dirSection">
                <span>{t('Closest first')}</span>
                <small>{t('Straight-line distance')}</small>
              </div>
            )}
            {!results.length && (
              <div className="emptyDir">
                <Compass />
                <b>{t('No matches here')}</b>
                <p>{t('Try a larger radius or clear the filters.')}</p>
                <button className="dirPrimary" onClick={reset}>
                  {t('Clear filters')}
                </button>
              </div>
            )}
            {shown.map((p) => (
              <button className="dirRow" key={p.id} aria-pressed={p.id === pin?.id} onClick={() => pick(p)}>
                <LocationIcon p={p} />
                <span>
                  <b>{name(p)}</b>
                  <small>{addressLine(p)}</small>
                </span>
                <span>
                  {centre && <em>{distance(p, centre)}</em>}
                  {hasRoad(p, walk) ? (
                    <ChevronRight size={17} />
                  ) : (
                    <small className="warnRoad">{t('Map only')}</small>
                  )}
                </span>
              </button>
            ))}
            {results.length > limit && (
              <button className="moreRows" onClick={() => page(limit + 36)}>
                {t('Show more')} · {count(results.length - limit)}
              </button>
            )}
          </>
        </div>
        {pin && !drop && (
          <footer className="dirChoice">
            <div className="pickDetails">
              <div className="pickTitle">
                <b>{name(pin)}</b>
                <button
                  aria-label="Deselect location"
                  onClick={() => {
                    choosePin(null)
                    inspect(null)
                    expand(false)
                  }}
                >
                  <X size={16} />
                </button>
              </div>
              {routeStops.has(pin.id) && (
                <span>
                  {t('Along the way')} · +{Math.ceil(routeStops.get(pin.id).extra / 60)} min{' '}
                  {t('extra travel')} · {pin.visit} min {t('visit')}
                </span>
              )}
              {nearbyTown && (
                <span>
                  {t('Near')} {nearbyTown.name} · {districtOf(nearbyTown)} District
                </span>
              )}
              <small>{pin.custom ? t('Map pin') : addressLine(pin)}</small>
              {viaPin && (
                <span className={noRoad ? 'roadError' : 'matchNote'}>
                  {unknown
                    ? t('Checking roads…')
                    : checked?.error
                      ? t('Map unavailable')
                      : noRoad
                        ? t('No road match. Move the pin closer to a road.')
                        : t(modeName) + ' · ' + t('Road match') + ' ' + checked.match.gap + ' m'}
                </span>
              )}
              {pin.custom && (
                <>
                  {checked?.options?.length > 1 && checkRoad && (
                    <select
                      className="roadChoices"
                      aria-label={t('Road match')}
                      value={pin.edge ?? checked.match?.edge}
                      onChange={(e) => {
                        let edge = +e.target.value
                        choosePin({ ...pin, edge, id: pin.id.split('^')[0] + '^' + edge })
                      }}
                    >
                      {checked.options.map((q, i) => (
                        <option key={q.edge} value={q.edge}>
                          {t('Road match')} {i + 1} · {q.gap} m · {q.y > pin.y ? 'N' : 'S'}
                          {q.x > pin.x ? 'E' : 'W'}
                        </option>
                      ))}
                    </select>
                  )}
                  {checkRoad && (
                    <label className="confirmRoad">
                      <input type="checkbox" checked={accept} onChange={(e) => approve(e.target.checked)} />
                      {t('I checked the pin and road')}
                    </label>
                  )}
                  <details className="geoDiagnostic">
                    <summary>{t('Location details')}</summary>
                    <button onClick={() => setReveal(!reveal)}>
                      {reveal ? addressLine(pin) : t('Show coordinates')}
                    </button>
                    <small>{t('A road match does not confirm walking access.')}</small>
                  </details>
                </>
              )}
              {same && <span className="roadError">{t('Choose two different places')}</span>}
              {!viaPin && noRoad && <span className="roadError">{t('No nearby road for this mode.')}</span>}
            </div>
            <div className="dirActs">
              {viaPin ? (
                <button
                  onClick={() => {
                    inspect(pin)
                    dropMode()
                  }}
                >
                  <MapPin size={16} />
                  {t('Move pin')}
                </button>
              ) : (
                <button onClick={() => around(pin)}>
                  <Compass size={16} />
                  {t('Nearby')}
                </button>
              )}
              {explore && !pin.kind ? (
                <button className="dirPrimary" onClick={() => around(pin)}>
                  {t('Explore nearby')}
                </button>
              ) : (
                <button
                  className="dirPrimary"
                  disabled={
                    (checkRoad && !accept) ||
                    (!explore && ((!!noRoad && (viaPin || isVia)) || unknown || same))
                  }
                  onClick={commit}
                >
                  {t(
                    pin.custom && !explore
                      ? 'Use this point'
                      : noRoad && !explore && !viaPin && !isVia
                        ? 'Keep in draft'
                        : labelFor[role],
                  )}
                  <ChevronRight size={16} />
                </button>
              )}
            </div>
          </footer>
        )}
      </div>
    </dialog>,
    document.body,
  )
}

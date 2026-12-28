import React, { useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ListFilter, Search, X } from 'lucide-react'
import { areas, categories, districtOf, find, group, near, travel } from './catalog.js'
import { dist } from './plans.js'
import { Row } from './UI.jsx'
import { useText } from './i18n.js'

// Each renderer supplies its own projected points. Only mount the rows on demand.
// A camera frame updates a ref, never the React tree or the route calculation.
export default function MapPlaces({ ref, choose, centre, home = false }) {
  const { t } = useText()
  const rows = useRef([]),
    trigger = useRef(),
    count = useRef()
  const [snapshot, show] = useState(null)
  useImperativeHandle(
    ref,
    () => ({
      update(places) {
        rows.current = places
        const button = trigger.current
        if (!button) return
        if (button.hidden !== !places.length) button.hidden = !places.length
        const n = places.length.toLocaleString('en-GB')
        if (count.current.textContent !== n) count.current.textContent = n
        if (!button.hidden && button.offsetWidth) {
          const { offsetLeft: x, offsetTop: y, offsetWidth: w, offsetHeight: h } = button
          return [x - 3, y - 4, x + w + 3, y + h + 4]
        }
      },
    }),
    [],
  )
  // The illustrated place models are not geographic maps. Use real atlas
  // coordinates here instead of pinning neighbouring sites on the miniature.
  useLayoutEffect(() => {
    if (centre) ref.current?.update(near(centre, Infinity))
  }, [centre?.id, ref])
  const title = t(centre ? 'Nearby places' : 'Places in view')
  return (
    <>
      <button
        ref={trigger}
        type="button"
        hidden
        aria-haspopup="dialog"
        className={'mapPlaces' + (home ? ' homePlaces' : '')}
        aria-label={title}
        onClick={() => show(rows.current)}
      >
        <ListFilter size={17} />
        <span>{title}</span>
        <b ref={count} />
      </button>
      {snapshot &&
        createPortal(
          <SightList
            places={snapshot}
            title={title}
            centre={centre}
            dismiss={() => show(null)}
            choose={choose}
          />,
          document.body,
        )}
    </>
  )
}

function SightList({ places, title, centre, dismiss, choose }) {
  const { t, name } = useText()
  const [query, search] = useState(''),
    [interest, select] = useState('All'),
    [district, filter] = useState(''),
    [limit, more] = useState(24)
  const dialog = useRef(),
    scroller = useRef()
  useLayoutEffect(() => {
    const node = dialog.current
    node.showModal()
    return () => node.close()
  }, [])
  useLayoutEffect(() => {
    more(24)
    scroller.current.scrollTop = 0
  }, [query, district, interest])
  const districts = useMemo(() => [...new Set(places.map(districtOf).filter(Boolean))].sort(), [places])
  const results = useMemo(() => {
    const matches = places.filter(
      (p) => (!district || districtOf(p) === district) && (interest === 'All' || group(p) === interest),
    )
    if (!query.trim()) return matches
    const included = new Set(matches.map((p) => p.id))
    return find(query, false, matches.length, (p) => included.has(p.id))
  }, [places, query, interest, district])
  return (
    <dialog
      className="sightBrowser"
      ref={dialog}
      aria-labelledby="sights-title"
      onCancel={dismiss}
      onClick={(e) => {
        if (e.target === dialog.current) dismiss()
      }}
    >
      <div className="sightContents">
        <div className="sightTitle">
          <h2 id="sights-title">{title}</h2>
          <button type="button" aria-label={t('Close places')} onClick={dismiss}>
            <X size={19} />
          </button>
        </div>
        {centre && (
          <p className="sightOrigin">
            {name(centre)} · {t('Within 15 km in a straight line')}
          </p>
        )}
        <label className="sightSearch">
          <Search size={17} />
          <input
            type="search"
            aria-label={t('Find a place or landmark')}
            placeholder={t('Find a place or landmark')}
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <div className="sightFilters">
          <select value={district} onChange={(e) => filter(e.target.value)} aria-label={t('District')}>
            <option value="">{t('All districts')}</option>
            {districts.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
          <select value={interest} aria-label={t('Interests')} onChange={(e) => select(e.target.value)}>
            {categories.map((g) => (
              <option key={g} value={g}>
                {t(g === 'All' ? 'All interests' : g)}
              </option>
            ))}
          </select>
          <output aria-live="polite">{results.length.toLocaleString('en-GB')}</output>
        </div>
        <div className="sightResults" ref={scroller}>
          {results.slice(0, limit).map((p) => (
            <Row
              key={p.id}
              p={p}
              sub={[t(p.kind), name(areas[p.area]), centre ? dist(travel(centre, p)) : districtOf(p)]
                .filter((s, i, arr) => s && arr.indexOf(s) === i)
                .join(' · ')}
              onClick={() => {
                dismiss()
                choose(p)
              }}
            />
          ))}
          {!results.length && <p>{t('No matching places in this area.')}</p>}
          {results.length > limit && (
            <button type="button" className="sightMore" onClick={() => more(limit + 24)}>
              {t('Show more')} · {results.length - limit}
            </button>
          )}
        </div>
      </div>
    </dialog>
  )
}

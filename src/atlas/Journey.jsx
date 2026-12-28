import React, { useState, useEffect } from 'react'
import { ChevronRight, ChevronLeft, Route, Orbit, Plus, ArrowRight, MapPin } from 'lucide-react'
import { useAtlas } from './state.js'
import { useText } from './i18n.js'
import { ordered, duration, dist, schedule, clock, visit } from './plans.js'
import { get, areas, travel } from './catalog.js'
import { highlights } from './highlights.js'
import { story } from './guide.js'
import { calculate } from './service.js'
import { Save, Button, Art } from './UI.jsx'

const reason = (p) => highlights[p.id]?.[1] || story(p, areas[p.area], []).split(/(?<=\.) /)[0]
const signed = (value, fmt) => (value >= 0 ? '+' : '−') + fmt(Math.abs(value))
export function highlightsFor(o) {
  if (!o) return []
  return o.featured.length
    ? o.featured
    : o.fit.length
      ? o.fit
      : o.more.filter((x) => x.window !== 'outside').slice(0, 5)
}
export function corridorDraft(plan) {
  const ps = ordered(plan),
    g = get('galle')
  if (
    plan.walk ||
    plan.stops.length >= 60 ||
    ps.some((p) => p.id === 'galle') ||
    plan.stops.some((q) => q.via)
  )
    return null
  if (!ps.some((p) => p.y < 610000 && p.x > 8027000) || !ps.some((p) => p.y > 643000 && p.x < 8010000))
    return null
  const stops = [...plan.stops]
  let leg = 0,
    cost = Infinity
  for (let i = 0; i < ps.length - 1; i++) {
    const delta = travel(ps[i], g) + travel(g, ps[i + 1]) - travel(ps[i], ps[i + 1])
    if (delta < cost) {
      leg = i
      cost = delta
    }
  }
  stops.splice(
    leg,
    0,
    visit('galle', stops[leg - 1]?.day || 1, { locked: true, via: true, dwell: 0, access: 0 }),
  )
  return { ...plan, stops, avoid: true, coastal: true, priorAvoid: plan.avoid }
}
function checkCoast(route, base) {
  const ps = route.legs.flatMap((l) => l.points),
    orig = base.legs.flatMap((l) => l.points)
  const seen = ['mirissa', 'hikkaduwa', 'bentota', 'kalutara']
    .map(get)
    .filter((q) => q && ps.some(([x, y]) => Math.hypot(x - q.x, y - q.y) < 4000))
  if (seen.length < 2 || !seen.some((p) => ['hikkaduwa', 'bentota'].includes(p.id))) return []
  if (
    !ps
      .filter((_, i) => i % 35 === 0)
      .some(([x, y]) => orig.every(([u, v]) => Math.hypot(x - u, y - v) > 550))
  )
    return []
  return seen
}
export function CoastCompare() {
  const a = useAtlas(),
    { t: r, sc, route, edit } = a,
    { t } = useText(),
    [opt, set] = useState(null)
  useEffect(() => {
    let live = true
    set(null)
    const next = corridorDraft(r)
    if (!next) return
    calculate('route', { stops: ordered(next), walk: false, avoid: next.avoid })
      .then((res) => {
        const near = checkCoast(res, route)
        if (live && near.length) set({ next, s: schedule(next, res), near })
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [r, route])
  if (r.walk) return null
  if (r.coastal)
    return (
      <div className="sectionline">
        <b>{t('Coastal via Galle')}</b>
        <button
          className="link"
          onClick={() =>
            edit({
              stops: r.stops.filter((p) => !(p.via && p.id === 'galle')),
              coastal: false,
              avoid: r.priorAvoid,
            })
          }
        >
          {t('Fastest available')}
        </button>
      </div>
    )
  if (!opt) return null
  return (
    <button className="coastal" onClick={() => edit(opt.next)}>
      <Route size={21} />
      <span>
        <b>{t('Coastal via Galle')}</b>
        <small>
          {signed(opt.s.meters - sc.meters, dist)} · {signed(opt.s.travel - sc.travel, duration)} ·{' '}
          {clock(opt.s.end)}
          <br />
          {opt.near.map((q) => q.name).join(' · ')}
        </small>
      </span>
      <ChevronRight size={17} />
    </button>
  )
}
export function FeatureRail() {
  const a = useAtlas(),
    { v, patch, options, routeState, go } = a,
    { t, name } = useText()
  const list = highlightsFor(options)
  if (!list.length)
    return routeState.loading ? (
      <p className="sub" role="status">
        {t('Checking detours…')}
      </p>
    ) : null
  const active =
    list.find((q) => q.id === v.pick) || list.find((q) => q.p.photo && highlights[q.id]) || list[0]
  return (
    <section className="featureRail">
      <h3>{t('Places along the way')}</h3>
      <div
        className="railCards"
        onScroll={(e) => {
          const box = e.currentTarget
          clearTimeout(box.timer)
          box.timer = setTimeout(() => {
            if (!box.isConnected) return
            const best = [...box.children].sort(
              (a, b) => Math.abs(a.offsetLeft - box.scrollLeft) - Math.abs(b.offsetLeft - box.scrollLeft),
            )[0]
            if (best) patch({ pick: best.dataset.id })
          }, 150)
        }}
        ref={(el) => {
          if (el && !el.dataset.ready) {
            const i = list.indexOf(active)
            if (i > 0) el.scrollLeft = el.children[i]?.offsetLeft - el.offsetLeft
            el.dataset.ready = 1
          }
        }}
      >
        {list.map((q) => (
          <article key={q.id} data-id={q.id} className={q === active ? 'active' : ''}>
            <button
              onClick={() => {
                patch({ pick: q.id })
                go({ page: 'plan', discovery: q.id, fly: a.motion })
              }}
              aria-label={t('View in 3D') + ' · ' + q.p.name}
            >
              <Art p={q.p} />
              <span>
                <strong>{name(q.p)}</strong>
                <small>
                  +{duration(q.total)} ·{' '}
                  {t(!q.confident ? 'Check access' : q.fit ? 'Fits your time' : 'Longer stop')}
                </small>
              </span>
            </button>
            <Save p={q.p} />
          </article>
        ))}
      </div>
      <Button
        icon={Orbit}
        label="Explore stops in 3D"
        kind="gold wide"
        onClick={() => go({ page: 'plan', discovery: active.id, overview: true })}
      />
    </section>
  )
}
export function RouteCard({ list }) {
  const a = useAtlas(),
    { t, name } = useText(),
    q = list.find((x) => x.id === a.v.pick) || list.find((x) => x.p.photo && highlights[x.id]) || list[0]
  if (!q) return null
  const i = list.indexOf(q),
    p = q.p
  return (
    <div className="routeCard">
      <button
        className="rcArt"
        aria-label={p.name}
        onClick={() => a.go({ page: 'plan', discovery: p.id, fly: a.motion })}
      >
        <Art p={p} />
      </button>
      <div>
        <div className="sectionline">
          <small>
            {i + 1} / {list.length} · {p.kind} · +{duration(q.total)}
          </small>
          <Save p={p} />
        </div>
        <strong>{name(p)}</strong>
        <p>{reason(p)}</p>
        <div className="rcBtns">
          <Button
            label="View in 3D"
            kind="gold"
            icon={Orbit}
            onClick={() => a.go({ page: 'plan', discovery: p.id, fly: a.motion })}
          />
          <Button label="Add stop" disabled={a.staging} onClick={() => a.add(p.id, q)} />
          <button
            aria-label="Previous idea"
            onClick={() => a.patch({ pick: list[(i + list.length - 1) % list.length].id })}
          >
            <ChevronLeft />
          </button>
          <button aria-label="Next idea" onClick={() => a.patch({ pick: list[(i + 1) % list.length].id })}>
            <ChevronRight />
          </button>
        </div>
      </div>
    </div>
  )
}
export function useProposal(q) {
  const a = useAtlas(),
    { t: r, v, patch } = a,
    [state, set] = useState(null)
  let id = q?.id
  useEffect(() => {
    if (!q || !v.fly || !a.motion) return
    const timer = setTimeout(() => patch({ fly: false }), 1050)
    return () => clearTimeout(timer)
  }, [id, v.fly, a.motion])
  useEffect(() => {
    if (!q) return
    let live = true
    const stops = [...r.stops],
      leg = q.leg
    stops.splice(leg, 0, visit(id, stops[leg - 1]?.day || 1, { access: q.access }))
    const next = { ...r, stops }
    calculate('route', { stops: ordered(next), walk: r.walk, avoid: r.avoid })
      .then((res) => {
        if (live) set({ r, id, next, res })
      })
      .catch((e) => {
        if (live) set({ r, id, error: e.message })
      })
    return () => {
      live = false
    }
  }, [r, id, q?.leg, q?.access])
  if (!q || state?.r !== r || state.id !== id) return null
  if (state.error) return state
  const next = {
    ...state.next,
    stops: state.next.stops.map((s, i) => (i === q.leg ? { ...s, dwell: v.dwell ?? s.dwell } : s)),
  }
  return { next, res: state.res, s: schedule(next, state.res) }
}
export function Discovery({ q, list, proposal }) {
  const a = useAtlas(),
    { v, patch, sc, t: r } = a,
    { t, name } = useText()
  if (!q) return <Button label="Back to route" onClick={a.back} />
  const i = list.indexOf(q),
    p = q.p,
    n = proposal?.s,
    at = n?.visits[q.leg]
  const move = (delta) => {
    if (i + delta >= list.length) {
      a.back()
      return
    }
    patch({
      discovery: list[i + delta].id,
      dwell: undefined,
      scene: true,
      overview: !!v.overview,
      fly: !v.overview && a.motion,
    })
    document.querySelector('.body-scroll')?.scrollTo(0, 0)
  }
  const focus = () => patch({ scene: true, overview: false, fly: false })
  const apply = () => {
    if (!n || r !== a.t || r.stops.length >= 60) return
    a.edit(proposal.next)
    a.say('Stop added · Undo')
    a.go({ page: 'plan', pick: list[i + 1]?.id || list[0]?.id }, true)
  }
  return (
    <div className="discovery">
      <div className="routeStrip">
        {ordered(r).map((k, j) => (
          <React.Fragment key={j}>
            {j > 0 && <ArrowRight size={14} />}
            <span>{name(k)}</span>
          </React.Fragment>
        ))}
      </div>
      <div className="sectionline">
        <small>
          {t('Suggested stop')} · {i + 1} / {list.length}
        </small>
        <Save p={p} />
      </div>
      <div className="placeTitle">
        <h2>{name(p)}</h2>
        <button className="thumb" onClick={focus} aria-label={t('Place model') + ' · ' + name(p)}>
          <Art p={p} />
        </button>
      </div>
      <div className="visitedTime" role="status">
        {n ? (
          <>
            <div>
              <small>{t('Arrival')}</small>
              <b>
                {clock(sc.end)} → {clock(n.end)}
              </b>
            </div>
            <strong>{signed(n.elapsed - sc.elapsed, duration)}</strong>
          </>
        ) : (
          proposal?.error || t('Checking detours…')
        )}
      </div>
      <div className="pair">
        <Button
          kind="gold"
          disabled={!n || r.stops.length >= 60}
          icon={Plus}
          label="Add stop"
          onClick={apply}
        />
        {v.overview || v.fly || v.scene === false ? (
          <Button icon={Orbit} label={v.fly ? 'Skip animation' : 'View in 3D'} onClick={focus} />
        ) : (
          <Button label="Skip" onClick={() => move(1)} />
        )}
      </div>
      <div className="sectionline navIdeas">
        <button className="link" disabled={i === 0} onClick={() => move(-1)}>
          <ChevronLeft size={18} />
          {t('Previous place')}
        </button>
        <button
          className="link"
          disabled={list.length === 1}
          onClick={() => move(i === list.length - 1 ? -i : 1)}
        >
          {t(i === list.length - 1 && list.length > 1 ? 'First place' : 'Next place')}
          <ChevronRight size={18} />
        </button>
      </div>
      <p className="storyCopy">{reason(p)}</p>
      <button className="link" onClick={() => a.open(p)}>
        <MapPin size={17} />
        {t('Local guide')} · {p.kind}
      </button>

      <div className="stopLeg">
        <p className="sub">
          {t('Proposed route')} · {name(ordered(r)[q.leg])} → <b>{p.name}</b> → {name(ordered(r)[q.leg + 1])}
        </p>
        {n && (
          <p>
            {clock(at.at)} · {signed(n.travel - sc.travel, duration)} {t(r.walk ? 'Walking' : 'Driving')} ·{' '}
            {q.access} min {t('access')}
          </p>
        )}
      </div>
      <label>
        {t('Visit length')} · min
        <input
          type="number"
          min="0"
          max="1440"
          value={v.dwell ?? p.visit}
          onFocus={() => v.fly && focus()}
          onChange={(e) => patch({ dwell: Math.min(1440, Math.max(0, Math.round(+e.target.value))) })}
        />
      </label>
      <p className="sub">
        {at?.window === 'outside'
          ? t('Outside mapped hours')
          : !q.confident
            ? t('Check access')
            : t('Estimated visit')}{' '}
        · {t(n && n.elapsed - sc.elapsed <= a.options.remaining ? 'Within budget' : 'Check remaining time')}
      </p>
    </div>
  )
}

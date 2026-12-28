import { priority } from './highlights.js'
import data from './data.json' with { type: 'json' }
import connections from './connections.json' with { type: 'json' }
import towns from './towns.json' with { type: 'json' }
import { art } from '../places.js'
export const { areas, places: sights, credits } = data
export const all = Object.values(areas)
export const classic = {
  colombo: 'lotus',
  anuradhapura: 'ruwan',
  jaffna: 'nallur-temple',
  trincomalee: 'nilaveli-beach',
  sigiriya: 'lion',
  kandy: 'tooth',
  ella: 'nine',
  yala: 'yala',
  galle: 'light',
}
export const groups = {
  Nature: ['Waterfall', 'Viewpoint', 'Nature', 'Garden', 'Park', 'Wildlife', 'Peak'],
  Coast: ['Beach', 'Lighthouse', 'Pier'],
  Heritage: ['Archaeology', 'Heritage', 'Ruins', 'Fort', 'Museum', 'Memorial', 'Monument'],
  Culture: ['Church', 'Buddhist temple', 'Hindu temple', 'Mosque', 'Sacred site', 'Gallery', 'Culture'],
  City: ['Market', 'Street', 'Bridge', 'Station', 'Landmark', 'Aquarium', 'Stadium', 'Shopping centre'],
}
export const categories = ['All', ...Object.keys(groups)]
export const travel = (a, b) => Math.hypot((a.x - b.x) * 1.103, (a.y - b.y) * 1.106)
export const group = (p) => p?.group || 'City'
export const validPoint = (p) =>
  p &&
  Number.isInteger(p.x) &&
  Number.isInteger(p.y) &&
  p.x >= 7950000 &&
  p.x <= 8205000 &&
  p.y >= 585000 &&
  p.y <= 996000
// Binary graph vertices are E5 integers. Only cross the geographic boundary here.
export function geographic(p) {
  return { longitude: p.x / 100000, latitude: p.y / 100000 }
}
export function coordinate(p) {
  const { longitude, latitude } = geographic(p)
  return [longitude, latitude]
}
export const point = (x, y, label = 'Map pin') => ({
  id: '@' + Math.round(x) + ',' + Math.round(y),
  x: Math.round(x),
  y: Math.round(y),
  name: label,
  custom: true,
})
export function gpsPoint(x, y, accuracy) {
  const p = point(x, y, 'Saved pin')
  const metres = Math.max(1, Math.ceil(accuracy))
  return { ...p, gps: true, accuracy: metres, id: p.id + '!' + metres }
}
export function parseCoordinates(text) {
  // Accept two decimal-degree numbers, including map URLs containing a lat/lon pair. Never fetch the URL.
  const line = String(text || '')
    .trim()
    .replace(/%2c/gi, ',')
  const explicit = /^https?:\/\//i.test(line) && /!3d(\d+\.\d+)!4d(\d+\.\d+)/i.exec(line)
  const match =
    explicit ||
    /^(?:geo:)?(\d{1,2}(?:\.\d+)?)\s*(?:[,;]|\s)\s*(\d{1,2}(?:\.\d+)?)$/i.exec(line) ||
    (/^https?:\/\//i.test(line) &&
      /(?:[?&](?:q|query|destination)=)(\d{1,2}\.\d+),\s*(\d{1,2}\.\d+)/i.exec(line))
  if (!match) return null
  let [, lat, lon] = match.map(Number)
  if (lat > 70 && lon < 11) [lat, lon] = [lon, lat]
  const p = point(1e5 * lon, 1e5 * lat)
  return validPoint(p) ? p : null
}
const groupsOfStops = {
  Transport: [
    'Bus station',
    'Bus stop',
    'Railway station',
    'Railway halt',
    'Airport',
    'Airport terminal',
    'Bicycle rental',
    'Station',
    'Ferry terminal',
    'Marina',
  ],
  Food: ['Café', 'Restaurant', 'Food court', 'Bakery', 'Tea shop', 'Quick meal', 'Ice cream'],
  Stays: ['Resort', 'Motel', 'Hotel', 'Hostel', 'Guest house', 'Campsite'],
  'Road stops': ['Fuel', 'EV charging', 'Parking', 'Services', 'Rest area'],
  Shopping: ['Shopping centre', 'Supermarket', 'Bookshop', 'Crafts', 'Gift shop'],
  Towns: ['city', 'town', 'village', 'hamlet', 'suburb', 'locality', 'neighbourhood'],
}
export const districtOf = (p) => p?.d || p?.district || areas[p?.area]?.d || ''
export const provinceOf = Object.fromEntries(all.map((p) => [p.d, p.pr]))
export const districts = Object.keys(provinceOf).sort()
export const categoryFor = (p) => (p.kind ? 'Sights' : p.d ? 'Areas' : p.category || 'Other')
export const hasRoad = (p, walk) => p.road === undefined || !!(p.road & (walk ? 2 : 1))
const stopTypes = new Map(
  Object.entries(groupsOfStops).flatMap(([group, types]) => types.map((type) => [type, group])),
)
const extra = towns.map(([name, x, y, kind, si, ta, src, district, hidden]) => ({
  id: 't' + src,
  name,
  x,
  y,
  si,
  ta,
  src,
  district,
  hidden,
  town: kind,
  category: stopTypes.get(kind) || 'Other',
}))
export const labels = extra.filter((p) => p.category === 'Towns')
export const byId = new Map([...all, ...sights, ...extra].map((p) => [p.id, p]))
const rankOf = (p) =>
  ({ city: 1, town: 2, suburb: 3, village: 4 })[p.town] || (p.category === 'Towns' ? 5 : 6)
export const atlasPoints = [
  ...all,
  ...sights,
  ...extra.filter((p) => !p.hidden).sort((a, b) => rankOf(a) - rankOf(b)),
]
export const districtTotals = (d) =>
  atlasPoints.reduce((sum, p) => sum + Number(!d || districtOf(p) === d), 0)
export const localities = labels.filter((p) => ['city', 'town', 'village', 'suburb'].includes(p.town))
export function closestTown(p) {
  let nearest = null,
    d = Infinity
  for (const a of localities) {
    const dist = travel(a, p)
    if (dist < d) {
      nearest = a
      d = dist
    }
  }
  return nearest
}
export function get(id) {
  const named = typeof id === 'string' && /^~(\d{7}),(\d{6}):(.{1,220})$/u.exec(id)
  if (named) {
    const p = { id, x: +named[1], y: +named[2], name: named[3], streetRef: true }
    if (validPoint(p)) return p
  }
  const custom =
    typeof id === 'string' && /^@(\d{7}),(\d{6})(?:!([1-9]\d{0,5}))?(?:\^([0-9]{1,8}))?$/.exec(id)
  if (custom) {
    const r = custom[3] ? gpsPoint(+custom[1], +custom[2], +custom[3]) : point(+custom[1], +custom[2])
    if (validPoint(r)) return custom[4] == null ? r : { ...r, id, edge: +custom[4] }
  }
  return byId.get(id)
}
export const normal = (s) =>
  String(s || '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\u200b-\u200d]/g, '')
    .replace(/[a-z\u00c0-\u024f]+/g, (m) => m.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))
    .replace(/[^\p{L}\p{M}\p{N}]/gu, '')
    .trim()
export const isPettah = (q) =>
  [
    'petta',
    'pettah',
    'pettastreet',
    'pettahstreet',
    'pitakotuwa',
    'pitakotuva',
    'පිටකොටුව',
    'புறக்கோட்டை',
    'pettahmarket',
  ].includes(normal(q))
export const alias = {
  ella: 'ella town ඇල්ල எல்ல',
  n6533610497: 'bambarakanda falls sri lanka බඹරකන්ද ඇල්ල',
  n5809896557: 'saint clairs falls st clairs falls',
  lotus: 'nelum kuluna නෙළුම් කුළුණ',
  green: 'galleface ගාලුමුවදොර',
  pettah: 'pettah petta pitakotuwa පිටකොටුව புறக்கோட்டை',
  lake: 'lake gregory ග්‍රෙගරි වැව',
  nine: 'nine arches bridge demodara ella ආරුක්කු නවයේ පාලම',
  ravana: 'rawana falls ravana falls rawana ella ravana ella රාවණා ඇල්ල',
  star: 'star fort tharaka kotuwa තාරකා කොටුව',
  red: 'red mosque masjid jami ul alfar',
  light: 'galle fort',
  tooth: 'dalada maligawa ශ්‍රී දළදා මාලිගාව',
  'nallur-temple': 'jaffna nallur',
  'nilaveli-beach': 'trincomalee',
  colombo: 'colombo city colombo fort kolamba kolombo කොළඹ கொழும்பு',
  matara: 'mathara maathara මාතර மாத்தறை',
  matale: 'mathale maathale මාතලේ மாத்தளை',
  nuwaraeliya: 'nuwara eliya nuwareliya nuwaraeliya nuwara eliya town little england නුවරඑළිය நுவரெலியா',
  kandy: 'mahanuwara මහනුවර கண்டி',
  galle: 'galle city gaalla ගාල්ල காலி',
  jaffna: 'yapanaya yalpanam යාපනය யாழ்ப்பாணம்',
  post: 'nuwara eliya post office',
}
const searchIndex = new Map(),
  bins = new Map(),
  key = (x, y) => Math.floor(x / 5000) * 1000 + Math.floor(y / 5000)
export const mainSearch = [...all, ...sights]
let nextRoad = 0
for (const p of byId.values()) {
  p.road = Number(connections[nextRoad++])
  Object.assign(p, geographic(p))
  if (p.d) p.count = sights.filter((s) => s.area === p.id || s.also === p.id).length
  if (p.kind) {
    p.group = Object.keys(groups).find((k) => groups[k].includes(p.kind)) || 'City'
    p.visit =
      {
        Street: 8,
        Market: 20,
        Station: 10,
        Beach: 35,
        Museum: 50,
        Gallery: 35,
        Viewpoint: 15,
        Waterfall: 25,
        Peak: 120,
        Wildlife: 120,
        Park: 35,
        Garden: 40,
        Bridge: 15,
        Monument: 10,
        Memorial: 12,
        Lighthouse: 15,
      }[p.kind] || 25
    p.visit =
      {
        khan: 5,
        red: 8,
        oldhall: 7,
        green: 35,
        clock: 8,
        dutch: 15,
        main: 8,
        second: 8,
        star: 35,
        nine: 45,
        leap: 50,
        ravana: 15,
        lion: 150,
        little: 70,
        royal: 90,
        hakgala: 75,
        yala: 180,
        tooth: 60,
        post: 10,
      }[p.id] ??
      p.minutes ??
      p.visit
    p.accessTime = {
      ravana: 8,
      nine: 45,
      little: 35,
      leap: 30,
      lion: 25,
      green: 12,
      star: 8,
      lake: 10,
      post: 6,
      red: 12,
      main: 10,
      second: 10,
      pettah: 10,
      khan: 8,
      lotus: 15,
      royal: 15,
      hakgala: 15,
    }[p.id]
    const cell = key(p.x, p.y)
    if (!bins.has(cell)) bins.set(cell, [])
    bins.get(cell).push(p)
  }
  const d = districtOf(p)
  const names = [
    p.name,
    p.si,
    p.ta,
    p.kind === 'Waterfall' ? p.name.replace(/water\s*fall(s)?/i, 'Falls') : null,
    p.town && p.name + ' ' + p.town,
  ]
    .filter(Boolean)
    .map(normal)
  const namesAlt = [alias[p.id], ...(p.aliases || '').split('|')].filter(Boolean).map(normal)
  const context = [
    p.zone,
    p.street,
    p.kind,
    p.group,
    p.town,
    p.category,
    p.area && areas[p.area].name,
    d,
    provinceOf[d],
  ]
    .filter(Boolean)
    .map(normal)
  searchIndex.set(p.id, { names, namesAlt, context, fields: [...names, ...namesAlt, ...context].join('|') })
}
export function find(q, withTowns = false, limit = 15, filter = () => true) {
  const pettah = isPettah(q)
  const v = pettah ? 'pettah' : normal(q)
  const pool = withTowns ? atlasPoints : mainSearch
  if (!v) return pool.filter(filter).slice(0, limit)
  const terms = pettah
    ? []
    : q
        .split(/[\s.,/]+/)
        .map(normal)
        .filter(Boolean)
  const matches = []
  for (const p of pool) {
    if (!filter(p)) continue
    const { names, namesAlt, context, fields } = searchIndex.get(p.id)
    if (!fields.includes(v) && (terms.length < 2 || !terms.every((w) => fields.includes(w)))) continue
    let score = names.includes(v)
      ? 0
      : names.some((n) => n.startsWith(v))
        ? 2
        : namesAlt.some((n) => n.includes(v))
          ? 3
          : names.some((n) => n.includes(v))
            ? 4
            : context.includes(v)
              ? 6
              : context.some((n) => n.includes(v))
                ? 8
                : terms.length > 1
                  ? 5
                  : Infinity
    if (!Number.isFinite(score)) continue
    if ((v === 'kolamba' && p.id === 'colombo') || (pettah && p.id === 'pettah')) score = -1
    if (score >= 5 && terms.length > 1 && names.some((n) => n.includes(terms[0]))) score -= 1.1
    if (score >= 2 && p.d && normal(alias[p.id]).includes(v)) score -= 2
    if (p.town) score += p.category === 'Towns' ? 0.6 : 0.8
    if (p.kind) score += 0.25
    matches.push({ p, score })
  }
  return matches
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map((r) => r.p)
}
export const inArea = (id) => sights.filter((p) => p.area === id || p.also === id)
export const near = (p, limit = 3) =>
  sights
    .filter((q) => p.id !== q.id && travel(p, q) < 15000)
    .sort((a, b) => travel(a, p) - travel(b, p))
    .slice(0, limit)
export const locate = (p) =>
  p.area || (p.d ? p.id : all.slice().sort((a, b) => travel(a, p) - travel(b, p))[0].id)
export const address = (p) =>
  p?.streetRef
    ? 'Mapped address or road · near ' + areas[locate(p)].name + ' · ' + areas[locate(p)].d + ' District'
    : p?.kind
      ? [p.zone, areas[p.area].name, p.kind, districtOf(p) + ' District'].filter(Boolean).join(' · ')
      : p?.d
        ? p.d + ' District · ' + p.pr
        : p?.town
          ? [p.town, p.district && p.district + ' District', provinceOf[p.district]]
              .filter(Boolean)
              .join(' · ')
          : p
            ? (p.gps ? '±' + p.accuracy + ' m · ' : '') + coordinate(p).reverse().join(', ')
            : ''
export const source = (p) =>
  p.evidence
    ? p.evidence
    : p.src?.startsWith('wiki:')
      ? 'https://en.wikipedia.org/wiki/' + encodeURIComponent(p.src.slice(5).replaceAll(' ', '_'))
      : p.src
        ? 'https://www.openstreetmap.org/' + (p.src[0] === 'w' ? 'way/' : 'node/') + p.src.slice(1)
        : 'https://www.openstreetmap.org/?mlat=' + p.y / 1e5 + '&mlon=' + p.x / 1e5
export const imageFor = (p) => p?.photo || p?.cover
export const picture = (p) => (imageFor(p) ? art(imageFor(p)) : '')
export const routes = [
  {
    name: 'Pettah in an hour',
    ids: ['khan', 'main', 'second', 'red', 'oldhall'],
    desc: 'Clock tower, market lanes and the striped mosque. Allow a little extra time in a crowd.',
  },
  {
    name: 'Fort to the sea',
    ids: ['clock', 'dutch', 'parliament', 'green'],
    desc: 'From the old clock tower to the open seafront. Set your finish for sunset.',
  },
  {
    name: 'A quieter Colombo',
    ids: ['museum', 'vihara', 'ganga', 'seema'],
    desc: 'Museum, shady paths and lake views. Check admission before setting out.',
  },
]
export function corridor(route, exclude, walk) {
  const found = [],
    visited = new Set()
  let offset = 0
  route.legs.forEach((leg, i) => {
    const ps = leg.points,
      local = new Set(),
      range = walk ? 1150 : 19100
    visited.clear()
    for (let j = 1; j < ps.length; j++) {
      let [x, y] = ps[j - 1],
        [u, v] = ps[j]
      for (
        let a = Math.floor((Math.min(x, u) - range) / 5000);
        a <= Math.floor((Math.max(x, u) + range) / 5000);
        a++
      )
        for (
          let b = Math.floor((Math.min(y, v) - range) / 5000);
          b <= Math.floor((Math.max(y, v) + range) / 5000);
          b++
        ) {
          let id = a * 1000 + b
          if (visited.has(id)) continue
          visited.add(id)
          for (let p of bins.get(id) || []) if (!exclude.has(p.id) && !p.island) local.add(p)
        }
    }
    const buckets = new Map()
    for (const p of local) {
      let best = Infinity,
        along = 0
      for (let j = 1; j < ps.length; j++) {
        const [x, y, m] = ps[j - 1],
          dx = ps[j][0] - x,
          dy = ps[j][1] - y
        const t = Math.max(0, Math.min(1, ((p.x - x) * dx + (p.y - y) * dy) / (dx * dx + dy * dy || 1)))
        const d = (p.x - x - t * dx) ** 2 + (p.y - y - t * dy) ** 2
        if (d < best) {
          best = d
          along = m + (ps[j][2] - m) * t
        }
      }
      const interest = priority(p),
        off = Math.sqrt(best)
      if (off > (walk ? range : interest >= 5 ? range : interest >= 3 ? 10000 : 5400)) continue
      if (
        !walk &&
        leg.meters > 30000 &&
        ((i === 0 && along < 3200) || (i === route.legs.length - 1 && along > leg.meters - 3200))
      )
        continue
      const key = Math.floor(along / (walk ? 600 : 10000)),
        bucket = buckets.get(key) || []
      bucket.push({ id: p.id, x: p.x, y: p.y, entry: p.entry, leg: i, along: offset + along, off, interest })
      buckets.set(key, bucket)
    }
    for (const group of buckets.values()) {
      group.sort((a, b) => b.interest - a.interest || a.off - b.off)
      found.push(...group.filter((r, n) => n < 14 || r.interest >= 5))
    }
    offset += leg.meters
  })
  return found
}

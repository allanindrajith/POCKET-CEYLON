export const media = (path) => globalThis.CEYLON_ASSETS?.[path] || path
export const art = (name) => media('/art/' + name + '.webp')
export const places = [
  {
    id: 'jaffna',
    name: 'Jaffna',
    region: 'Northern Province',
    photo: 'n-0',
    spot: 'Nallur Kandaswamy Temple',
    position: [-2.19, -9.92, 0.84],
    label: [-2.26, -9.95, 1.27],
    side: -1,
    angle: 0.36,
    scale: 4.7,
    kind: 'Heritage',
    note: 'Nallur’s golden temple tower rises above the flat northern peninsula. Look west from the tower and the coastline breaks into a chain of tiny islands.',
    focus: 'Follow the tiers of gold up to the temple finials.',
  },
  {
    id: 'anuradhapura',
    name: 'Anuradhapura',
    region: 'North Central Province',
    photo: 'stupa',
    spot: 'Ruwanwelisaya',
    position: [-2.75, -4.28, 1.04],
    label: [-3.11, -4.31, 1.33],
    side: -1,
    angle: -0.34,
    scale: 4,
    kind: 'Heritage',
    note: 'A white dome stands out above a canopy of green. In this ancient city, stupas and monastery ruins share the landscape with places of worship still in use.',
    focus: 'Turn the view to see the smaller dome beside the stupa.',
  },
  {
    id: 'trincomalee',
    name: 'Trincomalee',
    region: 'Eastern Province',
    photo: 'n-1',
    spot: 'Nilaveli coast',
    position: [2.95, -3.89, 0.39],
    label: [2.76, -3.79, 0.5],
    side: 1,
    angle: 0.53,
    scale: 3.7,
    kind: 'Coast',
    note: 'The east coast opens into pale sand and clear blue water. North of Trincomalee’s natural harbour, the shoreline at Nilaveli faces the open sea.',
    focus: 'Look past the palms for a white sail off the coast.',
  },
  {
    id: 'sigiriya',
    name: 'Sigiriya',
    region: 'Central Province',
    photo: 'n-2',
    spot: 'Lion Rock',
    position: [-0.27, -1.78, 1.54],
    label: [0.33, -1.82, 2.42],
    side: 1,
    angle: -0.42,
    scale: 4.16,
    kind: 'Heritage',
    note: 'A flat-topped rock rises above a forest of green. The approach to Sigiriya passes through gardens and pools before the climb to the remains of a palace.',
    focus: 'Tilt the island down to see the brick terraces on the summit.',
  },
  {
    id: 'kandy',
    name: 'Kandy',
    region: 'Central Province',
    photo: 'n-3',
    spot: 'Temple of the Tooth',
    position: [-1.32, 1.99, 1.16],
    label: [-1.94, 1.96, 1.59],
    side: -1,
    angle: 0.27,
    scale: 4.34,
    kind: 'Heritage',
    note: 'A lake curves along the edge of Kandy’s temple grounds. Between the tiled roofs and the water, the white octagonal pavilion catches the light.',
    focus: 'Orbit the lake for a side view of the octagonal pavilion.',
  },
  {
    id: 'colombo',
    name: 'Colombo',
    region: 'Western Province',
    photo: 's-0',
    spot: 'Lotus Tower',
    position: [-4.2, 4.3, 1.53],
    label: [-4.64, 4.49, 1.53],
    side: -1,
    angle: -0.59,
    scale: 3.68,
    kind: 'City',
    note: 'Colombo’s skyline runs along the western shore. Its most colourful landmark is shaped like a lotus bud on a tall green stem, high above the city.',
    focus: 'Switch to night to see the lights around the tower.',
  },
  {
    id: 'ella',
    name: 'Ella',
    region: 'Uva Province',
    photo: 's-1',
    spot: 'Nine Arch Bridge',
    position: [1.54, 4.46, 1.22],
    label: [2.58, 4.79, 1.62],
    side: 1,
    angle: 0.15,
    scale: 3.55,
    kind: 'Hills',
    note: 'A stone viaduct carries the railway across a green valley between Ella and Demodara. Watch the blue carriages bend around the curve, one by one.',
    focus: 'Lower the viewing angle to count the arches beneath the train.',
  },
  {
    id: 'yala',
    name: 'Yala',
    region: 'South east',
    photo: 's-2',
    spot: 'Yala National Park',
    position: [3.86, 6.03, 0.88],
    label: [4.34, 6.26, 1.03],
    side: 1,
    angle: 0.53,
    scale: 4.72,
    kind: 'Wildlife',
    note: 'Forest gives way to grassland, rock and lagoons in the south east. On this stretch of the miniature island, two elephants have stopped at the water’s edge.',
    focus: 'Zoom in to spot the calf alongside the larger elephant.',
  },
  {
    id: 'galle',
    name: 'Galle',
    region: 'Southern Province',
    photo: 's-3',
    spot: 'Galle Fort lighthouse',
    position: [-2.55, 8.53, 1.02],
    label: [-2.81, 8.64, 1.27],
    side: -1,
    angle: -0.33,
    scale: 4.25,
    kind: 'Coast',
    note: 'The lighthouse at Galle Fort marks the curve of the southern coast. Beside it, the old ramparts separate the tiled houses from the sea.',
    focus: 'Switch to night and follow the beam as it sweeps across the water.',
  },
]
export const indexed = Object.fromEntries(places.map((p) => [p.id, p]))
export const guide = [
  'colombo',
  'anuradhapura',
  'jaffna',
  'trincomalee',
  'sigiriya',
  'kandy',
  'ella',
  'yala',
  'galle',
]
export const clean = (ids) =>
  Array.isArray(ids)
    ? [...new Set(ids.filter((i) => typeof i === 'string' && Object.hasOwn(indexed, i)))]
    : []
export const swap = (ids, i, d) => {
  const list = ids.slice()
  if (i >= 0 && i < list.length && i + d >= 0 && i + d < list.length)
    [list[i], list[i + d]] = [list[i + d], list[i]]
  return list
}
export function filterPlaces(query, kind) {
  const text = query.trim().toLowerCase()
  return places.filter(
    (p) =>
      (kind === 'All' || p.kind === kind) &&
      [p.name, p.spot, p.region, p.kind].join(' ').toLowerCase().includes(text),
  )
}
export function asText(ids) {
  return [
    'Pocket Ceylon',
    'My Sri Lanka trip',
    '',
    ...clean(ids).map((id, i) => {
      const p = indexed[id]
      return i + 1 + '. ' + p.name + ' — ' + p.spot + '\n' + p.note + '\n'
    }),
    'A personal shortlist from the miniature island. Stop order is for exploration only.',
  ].join('\n')
}

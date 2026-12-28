import { media } from '../places.js'

// Subject studies and named places are intentionally separate. A species is never a waypoint.
export const parks = {
  'minneriya-gate': ['elephant', 'minneriya'],
  w409049428: ['elephant', 'udawalawe'],
  yala: ['leopard', 'elephant', 'crocodile', 'yala'],
  kaudulla: ['elephant'],
  n1105822183: ['elephant'],
  n2734695871: ['elephant'],
  n5404930955: ['elephant'],
  n7127999462: ['elephant'],
  w755382370: ['elephant', 'peafowl'],
  w733519316: ['sloth-bear', 'spotted-deer', 'leopard', 'wilpattu'],
  horton: ['sambar', 'horton-plains'],
  galway: ['junglefowl'],
  tw1133928094: ['crocodile', 'bundala'],
  n5388462422: ['peafowl'],
  w48893708: ['dehiwala'],
  n3497082508: ['pinnawala'],
  w816769045: ['ridiyagama'],
  pigeon: ['turtle'],
  n6250973513: ['turtle'],
  w148998476: ['turtle'],
  w710797650: ['turtle'],
  n4424483391: ['turtle'],
  tw1355342106: ['vankalai'],
  n10572932216: ['kalametiya'],
}
export const cascades = {
  n3301935943: 'dunhinda',
  n9606186707: 'diyaluma',
  n6533610497: 'bambarakanda',
  ravana: 'ravana',
  n5809896557: 'st-clairs',
  n247212347: 'devon',
  n3517289196: 'bopath',
  n2640665069: 'bopath',
  n5413804743: 'aberdeen',
}
export const naturalModels = (p) =>
  p?.kind === 'Waterfall'
    ? [cascades[p.id] || 'cascade-' + p.id]
    : p?.kind && Object.hasOwn(parks, p.id)
      ? parks[p.id]
      : p?.id === 'n254036900'
        ? ['sri-pada']
        : []
export function studyThumb(p) {
  const model = naturalModels(p)[0]
  return !model ? '' : media((model.startsWith('cascade-') ? '/cascades/' : '/wonders/') + model + '.webp')
}
export const priorityNature = (p) =>
  p.kind === 'Waterfall'
    ? cascades[p.id]
      ? 11
      : 0
    : parks[p.id]?.[0] === 'elephant'
      ? 12
      : parks[p.id]
        ? 9
        : 0

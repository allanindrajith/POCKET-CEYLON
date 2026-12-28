// Local English narrations and their text equivalents.
import { narration } from './narration.js'
export const newReadings = {
  minneriya:
    'Look along the edge of the reservoir at Minneriya. As the water recedes, fresh grass appears. Watch how closely the little elephant stays beside the adult.',
  dunhinda:
    'At Dunhinda Falls, follow the white column all the way down. Just above the pool, a cloud of fine spray drifts back up into the trees.',
  'sri-pada':
    'On Sri Pada, the first thing you see in the dark is a line of lights. Trace it uphill to the little courtyard at the summit.',
  udawalawe:
    'Here at Udawalawe, take a moment to watch the ears of an elephant. A slow fan, a pause, and then another. Even at rest, there is movement.',
  diyaluma:
    'At Diyaluma Falls, start at the top of the cliff. Follow the ledges down and notice where the stream changes direction before it drops again.',
  mirissa:
    'From the sand at Mirissa, follow the curve of the bay towards the rocks. Each wave draws a different line of white along the shore.',
  bambarakanda:
    'Look at the width of the water at the top of Bambarakanda Falls. Against that great wall of rock, it looks as thin as a thread.',
  ravana:
    'Near Ella, the water at Ravana Falls takes a winding route. See how it splits around the rocks, then gathers again at the next ledge.',
  'st-clairs':
    'At Saint Clair’s Falls, the tea country opens into a wide green valley. Let your eye travel across the whole cascade, from one white stream to the next.',
  devon:
    'At Devon Falls, look below the first long plunge. The water has more ground to cover, dropping in shorter steps between the dark rocks.',
  bopath:
    'Bopath Falls takes its name from the leaf of the sacred Bo tree. Look for the narrow stem at the top and the broad shape below.',
  aberdeen:
    'The steep green sides of the gorge frame Aberdeen Falls. Watch where the water hits the pool, and follow the ripples out to the quieter edges.',
}
export const readings = { ...narration, ...newReadings }
// Use destination IDs for the atlas. An animal card can also play its named habitat's guide.
export const recordedByPlace = {
  n254036900: 'sri-pada',
  n6533610497: 'bambarakanda',
  n9606186707: 'diyaluma',
  ravana: 'ravana',
  n3301935943: 'dunhinda',
  n5809896557: 'st-clairs',
  n247212347: 'devon',
  n3517289196: 'bopath',
  n2640665069: 'bopath',
  n5413804743: 'aberdeen',
  w409049428: 'udawalawe',
  'minneriya-gate': 'minneriya',
  w229404800: 'mirissa',
  colombo: 'colombo',
  lotus: 'colombo',
  anuradhapura: 'anuradhapura',
  ruwan: 'anuradhapura',
  jaffna: 'jaffna',
  'nallur-temple': 'jaffna',
  trincomalee: 'trincomalee',
  'nilaveli-beach': 'trincomalee',
  sigiriya: 'sigiriya',
  lion: 'sigiriya',
  kandy: 'kandy',
  tooth: 'kandy',
  ella: 'ella',
  nine: 'ella',
  n4683733160: 'ella',
  yala: 'yala',
  galle: 'galle',
  light: 'galle',
}
export const recordingForScene = {
  elephant: 'minneriya',
  'galle-fort': 'galle',
  'nine-arch': 'ella',
  nilaveli: 'trincomalee',
}

export function fieldNote(place, scene, copy) {
  let id = recordedByPlace[place?.id]
  if (scene?.animal && scene.id !== 'elephant') id = null
  if (!place && scene)
    id =
      recordingForScene[scene.id] || (Object.hasOwn(readings, scene.id) ? scene.id : recordedByPlace[scene.ref])
  const subject = (scene?.animal && !id ? scene.en : place?.name) || scene?.en
  const title = id === 'minneriya' ? 'Minneriya' : id === 'udawalawe' ? 'Udawalawe' : subject
  if (id && readings[id]) return { id, title, text: readings[id] }
  const text =
    copy ||
    (scene &&
      !scene.id.startsWith('cascade-') &&
      [scene.story, ...(scene.points || [])].filter(Boolean).join(' '))
  if (!text || !title) return null
  return { id: null, title, text: text.startsWith(title) ? text : title + '. ' + text }
}

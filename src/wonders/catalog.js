import { get, districtOf } from '../atlas/catalog.js'
import { media } from '../places.js'
// The reference id is used only to read public names, district and the estimated visit window.
export const groups = [
  'All',
  'Sri Pada',
  'Waterfalls',
  'Elephants',
  'Wildlife',
  'Mountains',
  'Zoos & safari parks',
  'Beaches',
  'Scenic walks',
  'Wild parks & forests',
  'Lakes & wetlands',
  'Gardens',
  'Heritage',
  'Marine life',
]
export const moments = [
  'Watch a sunrise',
  'See elephants',
  'Walk beside water',
  'Explore tea country',
  'Find a waterfall',
  'Under the sea',
]
const tour = 'https://www.srilanka.travel/attractions/'
const refs = {
  'sri-pada': tour + 'sri-pada-adams-peak',
  udawalawe: tour + 'udawalawe-national-park',
  minneriya: 'https://srilanka.travel/index.php?dev=asd&event=85&route=event%2Fupcoming',
  yala: tour + 'yala-national-park',
  bambarakanda: tour + 'bambarakanda-falls',
  mirissa: tour + 'mirissa',
  peradeniya: 'https://botanicgardens.gov.lk/service/royal-botanic-gardens-peradeniya/',
  'pekoe-trail': 'https://thepekoetrail.org/pekoe-stages/stage-01/',
  sigiriya: 'https://whc.unesco.org/en/list/202/',
  sinharaja: 'https://whc.unesco.org/en/list/405/',
  dambulla: 'https://whc.unesco.org/en/list/561/',
  'galle-fort': 'https://whc.unesco.org/en/list/451/',
}
export const orphanage = 'https://nationalzoo.gov.lk/pinnawala-elephant-orphanage/'
const zoo = 'https://nationalzoo.gov.lk/zoological-gardens/'
const raw = `sri-pada|n254036900|1|Sri Pada|ශ්‍රී පාදය|சிவனொளிபாத மலை|Follow a ribbon of lights from the forest to the summit. At first light, look for a long triangular shadow across the mist.|The summit is a pilgrimage destination for people of several faiths.|The low morning sun projects the peak’s outline across distant haze.
bambarakanda|n6533610497|2|Bambarakanda Falls|බඹරකන්ද ඇල්ල|பம்பரகந்த அருவி|A slender white ribbon drops down a high wall of rock.|Look for the narrow lip between the trees.|The stream spreads into spray near the base.
diyaluma|n9606186707|2|Diyaluma Falls|දියලුම ඇල්ල|தியலும அருவி|Follow the change in direction as water passes over successive shelves.|Higher ledges feed the vertical channels.|The last drop opens into a wider curtain.
ravana|ravana|2|Ravana Falls|රාවණා ඇල්ල|இராவணன் அருவி|Several short drops trace a winding path down a rock face near Ella.|Trace each change of direction from the lip.|Look for white water where two channels meet.
dunhinda|n3301935943|2|Dunhinda Falls|දුන්හිඳ ඇල්ල|துன்ஹிந்த அருவி|Mist rises where a bright column of water meets a sheltered pool.|A break in the canopy frames the upper fall.|The spray gives the lower gorge its smoky appearance.
st-clairs|n5809896557|2|St. Clair’s Falls|ශාන්ත ක්ලෙයාර් ඇල්ල|செயின்ட் கிளேர் அருவி|A broad curtain of water steps down through tea country.|A wide ledge breaks the sheet into smaller streams.|Try the low view to see the changing width.
devon|n247212347|2|Devon Falls|ඩෙවොන් ඇල්ල|டெவோன் அருவி|A long first plunge gives way to a sequence of smaller drops.|Watch the water leave the high lip.|The rock shelves redirect the lower stream.
bopath|n3517289196|2|Bopath Ella|බෝපත් ඇල්ල|போபத் அருவி|A narrow chute opens into the shape of a bo leaf.|The upper channel guides the water inward.|The flow fans out across the rock.
aberdeen|n5413804743|2|Aberdeen Falls|ඇබර්ඩීන් ඇල්ල|அபர்டீன் அருவி|Look through the green walls of the gorge to the pool below.|The falling stream runs close to the cliff.|The ledge beside the pool catches the spray.
little-adams-peak|little|5|Little Adam’s Peak|පුංචි ශ්‍රී පාදය|சின்ன ஆதாம் சிகரம்|Follow the rolling spine of an Ella ridge, distinct from Sri Pada.|The crest links a series of smaller rises.|Tea slopes frame the approach to Ella.
knuckles|n1290267083|5|Knuckles Range|දුම්බර කඳුවැටිය|நக்கிள்ஸ் மலைத்தொடர்|Read the jagged skyline as the clouds drift between the ridges.|Overlapping crests form the mountain profile.|The valleys below gather mist.
pidurangala|w258787124|5|Pidurangala|පිදුරංගල|பிதுரங்கல|A rounded granite summit opens onto the plains around Sigiriya.|The upper rock forms a broad lookout.|Look beyond the boulders for a distant outcrop.
bible-rock|n2361172725|5|Bible Rock|බතලේගල|பத்தலேகல|A flat crown rises steeply from the forest around Bathalegala.|See how the crown contrasts with the lower hills.|Rotate the cliff to inspect its outline.
worlds-end|w408035002|5|World’s End|ලෝකාන්තය|உலக முடிவு|Mist gathers below the abrupt edge of the Horton Plains plateau.|Grassland spreads behind the escarpment.|The steep face marks the transition into the valley.
liptons-seat|n598181176|5|Lipton’s Seat|ලිප්ටන් සීට්|லிப்டன் சீட்|Rows of tea trace the contours of a hill above Haputale.|Curving lines follow the ground.|Look past the shelter to the next ridge.
udawalawe|w409049428|9|Udawalawe|උඩවලව|உடவளவை|Watch an elephant and calf at the meeting point of scrub and open water.|Elephants use their trunks to collect water.|The open bank gives way to taller trees.
minneriya|minneriya-gate|9|Minneriya|මින්නේරිය|மின்னேரியா|An elephant family pauses beside the reservoir. Watch their trunks and ears.|Look at the spacing between adults and calves.|Seasonal changes expose fresh ground along the reservoir.
yala|yala|9|Yala|යාල|யால|Explore the contrast between dry scrub, scattered water and exposed rock.|A pool breaks up the dry terrain.|Large outcrops form a distinctive skyline.
wilpattu|w733519316|9|Wilpattu|විල්පත්තුව|வில்பத்து|A forest clearing surrounds one of the park’s characteristic natural lakes.|A villu is a natural basin that collects water.|Trees shelter the water’s edge.
bundala|tw1133928094|9|Bundala|බූන්දල|பூந்தல|Wading birds explore a southern wetland edged with reeds.|Shallow margins offer feeding grounds.|Open water and reeds create different habitats.
sinharaja|n4512854289|9|Sinharaja · Kudawa|සිංහරාජය|சிங்கராஜா|Follow a rainforest stream beneath a dense, layered canopy.|Look for patches of light reaching the water.|Trees of different heights share the canopy.
dehiwala|w48893708|6|Dehiwala Zoo|දෙහිවල සත්වෝද්‍යානය|தெகிவளை விலங்கியல் பூங்கா|Step through a palm-lined arch and explore three habitat studies.|An illustrative gateway introduces a managed collection.|Choose a habitat below to explore animal adaptations.
pinnawala|n3497082508|6|Pinnawala Zoo|පින්නවල සත්වෝද්‍යානය|பின்னவல விலங்கியல் பூங்கா|Explore a garden entrance inspired by open zoological spaces.|This zoological garden is separate from Pinnawala Elephant Orphanage.|Look for the broad shaded entrance beside the trees.
ridiyagama|w816769045|6|Ridiyagama Safari Park|රිදියගම සෆාරි උද්‍යානය|ரிதியகம சபாரி பூங்கா|A timber gate and safari vehicle introduce a managed open-range park.|The model suggests an entrance to a drive-through experience.|The habitat studies are educational illustrations.
mirissa|w229404800|7|Mirissa Beach|මිරිස්ස වෙරළ|மிரிஸ்ஸ கடற்கரை|Follow the curve of a south-coast beach to a rocky headland.|The wave fronts follow the bend of the shore.|Look for the small outcrop beyond the sand.
nilaveli|nilaveli-beach|7|Nilaveli Beach|නිලාවේලි වෙරළ|நிலாவெளி கடற்கரை|Pale sand and clear blue tones stretch across an open eastern shoreline.|The beach forms a long, gentle arc.|Look along the palm line from the low view.
hiriketiya|ref-hiriketiya-beach|7|Hiriketiya Beach|හිරිකැටිය වෙරළ|ஹிரிகெட்டிய கடற்கரை|Two points of land enclose a compact, curved bay.|Incoming waves bend with the bay.|The trees trace the upper beach.
bentota|bentota-beach|7|Bentota Beach|බෙන්තොට වෙරළ|பெந்தோட்டை கடற்கரை|A low sweep of sand faces the western sea.|Foam marks the changing edge of the sand.|An elevated view reveals the shape of the coast.
arugam-bay|w1173373754|7|Arugam Bay|ආරුගම් බොක්ක|அறுகம் குடா|Follow bands of surf around the bend of the bay.|Surface patterns reveal the direction of the swell.|A row of boards recalls the area’s surfing culture.
pasikudah|w179218768|7|Pasikudah Beach|පාසිකුඩා වෙරළ|பாசிக்குடா கடற்கரை|Explore a wide band of turquoise water beside a sandy bay.|The light water suggests the shallow shelf.|Colour in this illustration does not indicate actual depth.
casuarina|w364998120|7|Casuarina Beach|කැසුරිනා වෙරළ|கசூரினா கடற்கரை|A northern shoreline fringed by slender casuarina trees.|The foreshore stretches along a low coastal plain.|Compare the tree silhouettes with the palms of Mirissa.
galle-fort|light|8|Galle Fort ramparts|ගාලු කොටු පවුර|காலி கோட்டை மதில்|Walk above the sea toward the white lighthouse and red-tiled roofs.|The rampart separates the street from the water.|The tower stands at the edge of the fort.
galle-face|green|8|Galle Face Green|ගාලු මුවදොර|காலி முகத்திடல்|Follow the seafront promenade beneath colourful kites.|Open space stretches between city and shore.|Watch the kite tails move in the breeze.
gregory-lake|lake|8|Gregory Lake|ග්‍රෙගරි වැව|கிரிகரி ஏரி|Look across the water from a path in Nuwara Eliya.|A bend in the path brings the lake closer.|Boats cross the reflected hills.
horton-plains|n8666424739|8|Horton Plains walk|හෝර්ටන් තැන්න|ஹோர்டன் சமவெளி|A narrow path winds between grassland and cloud forest.|Tussocks of grass mark the high plain.|Watch mist pass through the low shrubs.
pekoe-trail|-|8|Pekoe Trail · Stage 1|පෙකෝ මංපෙත හන්තාන සිට ගලහ|பெக்கோ பாதை ஹந்தானை முதல் கலஹா வரை|A tea-country walk inspired by the first stage from Hanthana to Galaha.|A contour path winds between tea bushes.|The trail organisation provides current pass and access information.
madu-ganga|n13166897637|10|Madu Ganga|මාදු ගඟ|மாது கங்கை|Move between mangrove roots along a narrow passage of water.|Prop roots reach beyond the bank.|Sheltered channels form beneath the branches.
castlereagh|n4611290891|10|Castlereagh Reservoir|කාසල්රී ජලාශය|காசல்ரீ நீர்த்தேக்கம்|A highland reservoir reflects the surrounding hills.|A small sail gives scale to the wide water.|Watch cloud cover drift across the bank.
vankalai|tw1355342106|10|Vankalai|වන්කාලෙයි|வங்காலை|Open water and low vegetation shape a northern wetland.|Birds gather in shallow water in this illustration.|Reeds form a broken boundary around the lagoon.
kalametiya|n10572932216|10|Kalametiya|කලමැටිය|கலமெட்டிய|A boat sits among reeds in a southern lagoon.|Look for narrow passages through the reeds.|A flock moves across the open sky.
peradeniya|royal|11|Peradeniya Gardens|පේරාදෙණිය උද්‍යානය|பேராதனை பூங்கா|Look along an avenue framed by two lines of tall palms.|The spacing of the trees draws the eye forward.|Look up for overlapping fronds.
hakgala|hakgala|11|Hakgala Garden|හක්ගල උද්‍යානය|அக்கல பூங்கா|Curved flower beds lead through a cool highland garden.|Bright blooms trace the path.|Trees form a sheltered background.
seethawaka|n3416931209|11|Seethawaka Garden|සීතාවක උද්‍යානය|சீதாவாக்கை பூங்கா|A pond edges a garden in the island’s wet zone.|Leaves float on the pond surface.|The path follows the planted bank.
viharamahadevi|vihara|11|Viharamahadevi Park|විහාරමහාදේවී උද්‍යානය|விகாரமகாதேவி பூங்கா|Walk between shaded beds toward a fountain in Colombo.|Look for the contrast between shade and sun.|Water arcs above a circular basin.
sigiriya|lion|12|Sigiriya|සීගිරිය|சிகிரியா|From the gardens, trace the red rock all the way to the summit.|The crest holds the remains of an ancient complex.|The ordered gardens contrast with the rock face.
nine-arch|nine|12|Nine Arch Bridge|ආරුක්කු නවයේ පාලම|ஒன்பது வளைவுப் பாலம்|A train crosses a row of masonry arches between green hills.|The railway spans the valley.|Count the nine openings from the side.
jaffna-fort|w99282968|12|Jaffna Fort|යාපනය කොටුව|யாழ்ப்பாணக் கோட்டை|Turn the fort overhead to see its five-sided outline.|Corner bastions project beyond the wall.|The open centre contrasts with the thick ramparts.
dambulla|w431489913|12|Dambulla Cave Temple|දඹුල්ල ලෙන් විහාරය|தம்புள்ளை குகைக் கோயில்|Explore the relationship between the rock shelter and the temple frontage.|A broad overhang protects the entrance.|The line of roofs follows the stone.
elephant|Elephas_maximus|3|Sri Lankan elephant|ශ්‍රී ලංකා අලියා|இலங்கை யானை|An adult and calf pause at the water’s edge. Follow the trunk as it curls back towards the mouth.|Large ears help an elephant release body heat.|The muscular trunk draws up water and carries it to the mouth.
leopard|Panthera_pardus|4|Sri Lankan leopard|ශ්‍රී ලංකා කොටියා|இலங்கைச் சிறுத்தை|Watch the leopard scan the clearing, then flick the tip of its tail.|Rosettes break up the outline in dappled light.|The tip moves while the rest of the tail hangs still.
sloth-bear|Melursus_ursinus|4|Sri Lankan sloth bear|වලසා|தேன்கரடி|Watch the muzzle lower as the bear searches the ground.|The long muzzle helps draw insects from their nests.|Strong forelimbs help open insect colonies.
spotted-deer|Axis_axis|4|Spotted deer|තිත් මුවා|புள்ளி மான்|The deer lowers its head to graze, then listens.|Large ears turn to follow a sound.|Light spots blend with broken patches of sunlight.
sambar|Rusa_unicolor|4|Sambar deer|ගෝනා|கடமான்|A male sambar lifts its head to listen at the edge of the mist.|Antlers distinguish the mature male in this study.|A dark coat helps the deer blend into woodland shade.
macaque|Macaca_sinica|4|Toque macaque|රිළවා|செங்குரங்கு|A small primate balances on a branch and grooms its face.|Hair on the crown forms a distinctive cap.|A long tail helps with balance.
crocodile|Crocodylus_palustris|4|Mugger crocodile|හැල කිඹුලා|சதுப்புநில முதலை|Most of the body rests below the surface as the tail moves.|Raised eyes allow a low profile in water.|A muscular tail drives the animal forward.
peafowl|Pavo_cristatus|4|Indian peafowl|මොනරා|இந்திய மயில்|Watch the long train of a male peafowl unfold into a fan.|A crest rises above the head.|The display feathers carry eye-like markings.
junglefowl|Gallus_lafayettii|4|Sri Lanka junglefowl|වළි කුකුළා|இலங்கைக் காட்டுக்கோழி|A brightly coloured male searches through leaf litter.|Look for a contrasting patch in the comb.|The bird scratches through fallen leaves to find food.
turtle|green-turtle|13|Green sea turtle|කොළ කැස්බෑවා|பச்சைக் கடலாமை|Follow the rhythm of a turtle gliding over a reef.|A streamlined shell reduces drag.|The paired front flippers produce lift and thrust.
dolphin|spinner-dolphin|13|Spinner dolphin|දඟකාර ඩොල්ෆින්|சுழல் ஓங்கில்|Three dolphins rise and dip together below the surface.|A long slender beak gives the head its profile.|The tail flukes move vertically as the dolphin swims.
blue-whale|blue-whale|13|Blue whale|නිල් තල්මසා|நீலத் திமிங்கிலம்|A slow tail stroke brings the whale to the surface for air.|Grooves beneath the jaw expand during feeding.|The broad horizontal flukes power the dive.`

export const scenes = raw
  .trim()
  .split('\n')
  .map((line) => {
    const [id, ref, group, en, si, ta, story, first, second] = line.split('|'),
      g = Number(group)
    const animal = [3, 4, 13].includes(g),
      place = !animal && ref !== '-' ? get(ref) : null
    const home = animal
      ? g === 13
        ? 'Ocean'
        : g === 3
          ? 'Grassland'
          : id === 'crocodile'
            ? 'Fresh water'
            : ['spotted-deer', 'peafowl'].includes(id)
              ? 'Grassland'
              : 'Forest'
      : ''
    const district = animal ? '' : place ? districtOf(place) : 'Kandy'
    const source = animal
      ? g === 13
        ? 'https://www.fisheries.noaa.gov/species/' + ref
        : 'https://animaldiversity.org/accounts/' + ref + '/'
      : g === 6
        ? zoo
        : refs[id] ||
          'https://www.openstreetmap.org/?mlat=' +
            place.latitude +
            '&mlon=' +
            place.longitude +
            '#map=15/' +
            place.latitude +
            '/' +
            place.longitude
    const tags = [g]
    if (g === 3 || g === 13) tags.push(4)
    if (['udawalawe', 'minneriya'].includes(id)) tags.push(3)
    if (g === 1) tags.push(5)
    if (g === 6) tags.push('Managed care')
    if (g === 9 || animal) tags.push('Wild habitat')
    const experiences = []
    if ([1, 5].includes(g)) experiences.push(0)
    if (tags.includes(3)) experiences.push(1)
    if (['galle-face', 'gregory-lake', 'galle-fort', 'seethawaka'].includes(id)) experiences.push(2)
    if (['pekoe-trail', 'liptons-seat', 'st-clairs', 'devon', 'castlereagh'].includes(id)) experiences.push(3)
    if (g === 2) experiences.push(4)
    if (g === 13) experiences.push(5)
    const time = g === 1 || ref === '-' || g === 9 || g === 5 ? null : place?.visit || null
    const effort = ['galle-face', 'gregory-lake', 'peradeniya', 'viharamahadevi'].includes(id)
      ? 'Gentle'
      : g === 1 || id === 'pekoe-trail'
        ? 'Demanding'
        : g === 8
          ? 'Moderate'
          : null
    const setting = animal
      ? home
      : [
          '',
          'Highlands',
          'Fresh water',
          'Grassland',
          'Forest',
          'Highlands',
          'Managed care',
          'Coast',
          'Footpath',
          'Wild habitat',
          'Wetland',
          'Garden',
          'Cultural',
        ][g]
    const aliases = {
      'sri-pada': 'Sri Padaya Sri Paadaya Samanala Kanda Adam’s Peak Adams Peak සිරිපාදය ශ්‍රීපාදය',
      'little-adams-peak': 'Ella Little Adams Peak',
      'pekoe-trail': 'Hanthana Galaha tea hike',
      elephant: 'ali ඇත් අලි ඇතුන් elephants',
      'bible-rock': 'Bathalegala',
      leopard: 'kotiya දිවියා',
      dehiwala: 'National Zoological Gardens',
      'nine-arch': 'Demodara Ella',
      'galle-face': 'Colombo promenade',
      'arugam-bay': 'surfing',
    }
    const extra =
      g === 2
        ? 'waterfall falls දියඇලි දිය ඇලි அருவி'
        : g === 7
          ? 'beach වෙරළ கடற்கரை'
          : animal
            ? 'animal සතුන් விலங்கு'
            : ''
    const search = normalize(
      [
        en,
        si,
        ta,
        ref,
        aliases[id],
        district,
        home,
        groups[g],
        setting,
        place?.aliases,
        place?.name,
        extra,
        ...experiences.map((n) => moments[n]),
      ].join(' '),
    )
    return {
      id,
      ref,
      en,
      si,
      ta,
      g,
      source,
      home,
      district,
      setting,
      effort,
      time,
      tags,
      experiences,
      animal,
      search,
      story,
      points:
        g === 1
          ? ['The lit steps pass through forest on the way to the exposed summit.', first, second]
          : [first, second],
      photo: media('/wonders/' + id + '.webp'),
      access: animal ? null : refs[id] || g === 6 ? 'Visitor source' : 'Check locally',
    }
  })
export const byId = Object.fromEntries(scenes.map((o) => [o.id, o]))
export const filters = {
  cats: [],
  district: [],
  home: [],
  setting: [],
  effort: [],
  duration: [],
  access: [],
  q: '',
  moments: [],
  saved: false,
}
export function normalize(s) {
  return s
    .toLowerCase()
    .normalize('NFC')
    .replace(/[’']/g, '')
    .replace(/[.·_-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
export function filterList(state, saved = []) {
  let q = normalize(state.q)
  return scenes.filter((p) => {
    if (state.saved && !saved.includes(p.id)) return false
    if (q && !p.search.includes(q)) return false
    if (p.id === 'little-adams-peak' && ['adams peak', 'sri pada', 'ශ්‍රී පාදය', 'ශ්‍රීපාදය'].includes(q))
      return false
    if (state.cats.length && !state.cats.some((i) => p.tags.includes(i))) return false
    if (state.moments.length && !state.moments.some((i) => p.experiences.includes(i))) return false
    if (state.duration.length && (!p.time || !state.duration.some((m) => p.time <= m))) return false
    return ['district', 'home', 'setting', 'effort', 'access'].every(
      (k) => !state[k].length || state[k].includes(p[k] || 'Unknown'),
    )
  })
}
export function viewNames(p) {
  return p.g === 1
    ? ['Whole mountain', 'Along the steps', 'Summit', 'Shadow view']
    : p.g === 2
      ? ['Full cascade', 'Rock detail', 'Pool view']
      : p.g === 3
        ? ['Herd', 'Adult', 'Calf', 'Footprints']
        : p.g === 7
          ? ['Beach', 'Shoreline', 'Bay view']
          : p.animal
            ? ['Habitat', 'Close up', 'Side view']
            : p.g === 8
              ? ['Overview', 'On foot', 'Aerial view']
              : p.g === 6
                ? ['Entrance', 'Gate', 'Grounds']
                : ['Overview', 'Detail', 'Aerial view']
}
export const tourStops = {
  'galle-fort': ['Ramparts', 'Terracotta roofs', 'Ocean wall', 'Lighthouse'],
  'galle-face': ['Green', 'Kites', 'Promenade', 'Sea breeze'],
  'gregory-lake': ['Pine trees', 'Waterfront', 'Sailboats', 'Lake bend'],
  'horton-plains': ['Grassland', 'Tussocks', 'Mist', 'Forest edge'],
  'pekoe-trail': ['Hanthana', 'Tea rows', 'Ridge', 'Towards Galaha'],
  'sri-pada': ['Forest', 'Steps', 'Shrine', 'Summit'],
}

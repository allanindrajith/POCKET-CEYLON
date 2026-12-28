// Only intermediate points have a dwell time. Towns bookend each drive.
export const dayTrips = [
  ['Forts of the south', 'light', 'matara star w229404800 light galle'],
  ['Tea country waterfalls', 'n5809896557', 'hatton n247212347 n5809896557 w278510573 nuwaraeliya'],
  ['Rock and cave temples', 'lion', 'dambulla w431489913 lion sigiriya'],
  ['Architecture by the sea', 'green', 'dehiwala w1000695194 w1078848223 green colombo'],
  ['A Jaffna afternoon', 'nallur-temple', 'jaffna w99282968 n1148495533 nallur-temple w494233370 nallur'],
  ['Lagoons of Arugam Bay', 'w1173373754', 'an1874239095 w320728683 w169822283 w1173373754 arugambay'],
  ['Gardens and temple art', 'royal', 'peradeniya royal tooth n2343128711 digana'],
  ['Sacred Anuradhapura', 'ruwan', 'anuradhapura w278865151 ruwan w115767725 w1356595422 mihintale'],
  ['The eastern headland', 'nilaveli-beach', 'trincomalee w327738152 w439563994 nilaveli-beach nilaveli'],
  ['Ella to the lowlands', 'nine', 'ella nine ravana n1720902214 wellawaya'],
  ['South coast coves', 'dondra-head', 'weligama w229404800 dondra-head w318402035 dikwella'],
  ['Hill country gardens', 'hakgala', 'nanuoya post victoria seetha hakgala nuwaraeliya'],
  ['Mannar to the pier', 'w1557800161', 'mannar w588803641 w1557800161 w128806486 talaimannar'],
  ['A trail through Matale', 'w1197751507', 'kandy w1197751507 w316427428 dambulla'],
  ['Galle and the reef coast', 'w195275709', 'unawatuna light w23476769 w195275709 hikkaduwa'],
].map(([title, cover, ids]) => ({ title, cover, ids: ids.split(' ') }))

// Supplementary editorial links. These describe the attraction, not access rights or live hours.
const sl = 'https://www.srilanka.travel/attractions/'
export const highlights = {
  light: [
    sl + 'galle-fort',
    'See the white tower against the old sea walls. Allow time to walk from a public drop-off.',
  ],
  w195275709: [
    sl + 'hikkaduwa-beach',
    'Follow the curve of the reef coast and watch the waves from the sand.',
  ],
  w229404800: [
    sl + 'mirissa',
    'Pause by the crescent of sand below the palms. Check the beach approach before leaving the road.',
  ],
  green: [sl + 'galle-face-green', 'Look west for kites above the promenade and the sunset over the ocean.'],
  star: [
    'https://southernsrilanka.lk/destination/matara-star-fort',
    'Trace the points of the fort from above and compare them with the geometry of its moat.',
  ],
  lake: [sl + 'gregory-lake', 'Take in the hill silhouettes across the lake from the waterside.'],
  lion: [
    'https://whc.unesco.org/en/list/202/',
    'Look for the contrast between the geometric gardens and the sheer rock above.',
  ],
  nine: [
    sl + 'ella',
    'Rotate the valley to see the nine spans of the viaduct. Use an authorized viewing area.',
  ],
  ravana: [sl + 'ella', 'Take a look at the cascade from a permitted viewpoint. Check safe stopping access.'],
}
export function priority(p) {
  if (highlights[p.id]) return 7
  if (
    /Bentota Beach|Kalutara Bodhiya|Dondra Head Lighthouse|Mount Lavinia Beach|Pigeon Island|Weligama Bay/.test(
      p.name,
    )
  )
    return 6
  if (/^(waterfall|fort|lighthouse|wildlife|garden|museum|beach|viewpoint|archaeology)$/i.test(p.kind))
    return 3
  if (p.entry || p.accessTime != null) return 3
  if (/^(bridge|station|monument|memorial|market|street)$/i.test(p.kind)) return 0
  return 1
}

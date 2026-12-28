// Art-directed clearings on the illustrated island, in the same units as the nine landmarks.
// The road and terrain planners always take their coordinates from the atlas.
export const clearings = [
  ['w755382370', -0.54, -0.23, 0.79, -0.25, 1],
  ['n1105822183', -3.15, 2.07, 1.19, 0.33, 0.82],
  ['w409049428', 1.77, 6.63, 0.82, -0.4, 0.96],
  ['minneriya-gate', 0.89, -3.39, 0.67, 0.24, 0.9],
  ['n3301935943', 1.36, 4.48, 1.57, -0.22, 1, 'falls'],
  ['n3517289196', -2.93, 5.75, 1.63, 0.32, 0.85, 'falls'],
]
export const clearingsById = Object.fromEntries(
  clearings.map(([id, x, y, z, a, s, k]) => [id, [x, y, z + s * (k ? 1.15 : 0.94)]]),
)

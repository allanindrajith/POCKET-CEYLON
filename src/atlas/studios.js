import colombo from './colombo.json' with { type: 'json' }
import matara from './matara.json' with { type: 'json' }
import nuwaraeliya from './nuwaraeliya.json' with { type: 'json' }
export const lights = { colombo, matara, nuwaraeliya }
export const scenes = {
  colombo: {
    lotus: [0.24, -0.25, 4.2],
    green: [-0.71, 1.98, 0.19],
    pettah: [2.44, 0.58, 0.48],
    red: [1.93, -0.5, 1.99],
    clock: [-3.35, 0.3, 1.47],
  },
  matara: {
    star: [-2.32, -0.024, 0.9],
    mfort: [2.41, 0.69, 0.86],
    mbeach: [-0.98, 1.96, 0.33],
    'dondra-head': [3.84, 0.76, 2.25],
  },
  nuwaraeliya: { post: [-1.5, 0.56, 1.98], lake: [1.48, 1.97, 0.18], victoria: [1, 0.25, 0.68] },
}

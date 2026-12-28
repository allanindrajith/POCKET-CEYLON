// The two viewers use the same action names. Each mounted study owns its clock.
export const behaviours = {
  elephant: ['Drink', 'Ear fan', 'Smell the air', 'Dust bath'],
  leopard: ['Look around', 'Tail flick'],
  'sloth-bear': ['Sniff', 'Look around'],
  'spotted-deer': ['Graze', 'Listen'],
  sambar: ['Graze', 'Listen'],
  macaque: ['Groom', 'Look around'],
  crocodile: ['Tail sweep', 'Breathe'],
  peafowl: ['Display', 'Look around'],
  junglefowl: ['Peck', 'Wing stretch'],
  turtle: ['Flipper stroke', 'Turn'],
  dolphin: ['Surface', 'Tail sweep'],
  'blue-whale': ['Surface', 'Tail sweep'],
}
export const optionsFor = (id) => ['Natural rhythm', ...behaviours[id], 'Rest']

// Ease from the actual weights at the moment of interruption, even on rapid changes.
export function behaviourTrack(id) {
  const actions = optionsFor(id)
  const blend = { [actions[0]]: 1, elapsed: {} }
  const started = {}
  let selected = actions[0],
    from = { ...blend },
    start = 0
  return (time, state) => {
    const next = actions.includes(state?.action) ? state.action : actions[0]
    if (selected !== next) {
      from = { ...blend }
      // Keep the outgoing gesture's phase while it fades.
      if (!from[next]) started[next] = time
      selected = next
      start = time
    }
    let x = Math.min(1, Math.max(0, (time - start) / 0.78))
    x = x * x * (3 - 2 * x)
    for (const action of actions) {
      blend[action] = (from[action] || 0) * (1 - x) + Number(action === next) * x
      blend.elapsed[action] = time - (started[action] || 0)
    }
    blend.auto = blend[actions[0]]
    blend.localTime = time - start
    return blend
  }
}

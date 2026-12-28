// Two independent, filtered noise beds. These are environmental effects only.
export function ambience(g) {
  const ctx = new AudioContext(),
    buf = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate)
  const xs = buf.getChannelData(0)
  for (let i = 0; i < xs.length; i++) xs[i] = Math.random() * 2 - 1
  const out = ctx.createGain()
  out.gain.setValueAtTime(0, ctx.currentTime)
  out.gain.linearRampToValueAtTime(0.42, ctx.currentTime + 0.38)
  out.connect(ctx.destination)
  const surf = g === 7 || g === 13,
    falls = g === 2
  for (let i = 0; i < 2; i++) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain(),
      slow = ctx.createOscillator(),
      depth = ctx.createGain()
    src.buffer = buf
    src.loop = true
    src.playbackRate.value = i ? 0.936 : 1
    filter.type = i ? 'bandpass' : 'lowpass'
    filter.frequency.value = falls ? (i ? 2300 : 820) : surf ? (i ? 1020 : 310) : i ? 3400 : 220
    filter.Q.value = 0.69
    gain.gain.value = i ? 0.093 : 0.51
    depth.gain.value = gain.gain.value * (surf ? 0.85 : falls ? 0.16 : 0.46)
    slow.frequency.value = surf ? 0.16 : falls ? 0.22 : 0.125 + i * 0.116
    slow.connect(depth)
    depth.connect(gain.gain)
    src.connect(filter)
    filter.connect(gain)
    gain.connect(out)
    src.start()
    slow.start()
  }
  ctx.resume().catch(() => {})
  return () => {
    out.disconnect()
    ctx.close().catch(() => {})
  }
}

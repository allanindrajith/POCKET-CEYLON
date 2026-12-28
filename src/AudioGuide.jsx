import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Headphones, Pause, Play, RotateCcw, X, Captions, BookOpenText } from 'lucide-react'
import { useText } from './atlas/i18n.js'
import { media } from './places.js'
import { fieldNote } from './fieldNotes.js'
import './guidePlayer.css'

const message = {
  en: [
    'Audio guide',
    'Read along',
    'Close audio guide',
    'Pause guide',
    'Play guide',
    'Replay guide',
    'Playback speed',
    'Position',
    'English · Offline',
    'English · Device voice',
    'English · Transcript',
    'Audio unavailable. Read the guide below.',
    'Guide text',
  ],
  si: [
    'හඬ විස්තරය',
    'පෙළ බලන්න',
    'හඬ විස්තරය වසන්න',
    'මඳකට නවත්වන්න',
    'අහන්න',
    'නැවත අහන්න',
    'වේගය',
    'කාලය',
    'ඉංග්‍රීසි · නොබැඳි',
    'ඉංග්‍රීසි · උපාංග හඬ',
    'ඉංග්‍රීසි · පෙළ',
    'හඬ වාදනය කළ නොහැකියි. පහතින් විස්තරය කියවන්න.',
    'විස්තරය',
  ],
  ta: [
    'ஒலி வழிகாட்டி',
    'உரை',
    'வழிகாட்டியை மூடு',
    'இடைநிறுத்து',
    'கேளுங்கள்',
    'மீண்டும் கேள்',
    'வேகம்',
    'நேரம்',
    'ஆங்கிலம் · ஆஃப்லைன்',
    'ஆங்கிலம் · சாதன குரல்',
    'ஆங்கிலம் · உரை',
    'ஒலி கிடைக்கவில்லை. கீழே படிக்கவும்.',
    'விளக்கம்',
  ],
}
const format = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')
let release = null
export function stopGuide() {
  release?.()
}
function installedVoice() {
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return
  try {
    const local = window.speechSynthesis.getVoices().filter((v) => v.localService && /^en(-|_|$)/i.test(v.lang))
    return local.find((v) => v.default) || local.find((v) => /en[-_]GB/i.test(v.lang)) || local[0]
  } catch {
    return
  }
}
export function AudioGuide({ place, scene, copy, compact = false, onStart }) {
  const note = fieldNote(place, scene, copy)
  if (!note) return null
  return (
    <Reading key={note.title + '-' + (note.id || 'device')} note={note} compact={compact} onStart={onStart} />
  )
}
function Reading({ note, compact, onStart }) {
  const { lang } = useText(),
    m = message[lang] || message.en
  const [voice, choose] = useState(() => !note.id && installedVoice())
  const [open, display] = useState(false),
    [show, caption] = useState(false),
    [status, set] = useState('idle')
  const [position, update] = useState(0),
    [duration, length] = useState(0),
    [speed, rate] = useState(1)
  const engine = useRef(null),
    trigger = useRef(null),
    panel = useRef(null),
    owner = useRef(null)
  const audioURL = useRef(''),
    loading = useRef(null),
    wantsPlay = useRef(false)
  const canPlay = !!(note.id || voice),
    active = status === 'playing' || status === 'loading',
    error = status === 'failed'
  function drop() {
    const source = engine.current
    engine.current = null
    wantsPlay.current = false
    loading.current?.abort()
    loading.current = null
    if (audioURL.current) URL.revokeObjectURL(audioURL.current)
    audioURL.current = ''
    if (source instanceof HTMLAudioElement) {
      source.onplaying = source.onended = source.ontimeupdate = source.onerror = source.onloadedmetadata = null
      source.pause()
      source.removeAttribute('src')
      source.load()
    } else if (source && release === owner.current) {
      source.onend = source.onerror = null
      window.speechSynthesis.cancel()
    }
    if (release === owner.current) release = null
  }
  function close() {
    drop()
    display(false)
    set('idle')
    update(0)
    caption(false)
  }
  function pause() {
    const a = engine.current
    if (!a || a.ended) return
    wantsPlay.current = false
    if (note.id) a.pause()
    else window.speechSynthesis?.pause()
    set('paused')
  }
  function start(replay = false) {
    if (!canPlay) return
    if (release && release !== owner.current) release()
    onStart?.()
    if (replay || error || status === 'ended') {
      drop()
      update(0)
    }
    release = owner.current
    let source = engine.current
    const fails = () => {
      if (engine.current === source) {
        set('failed')
        caption(true)
      }
    }
    const ended = () => {
      if (engine.current === source) set('ended')
    }
    try {
      if (note.id) {
        if (!source) {
          source = new Audio()
          engine.current = source
          source.onloadedmetadata = () => length(Number.isFinite(source.duration) ? source.duration : 0)
          source.ontimeupdate = () => update(source.currentTime)
          source.onplaying = () => {
            if (!source.paused && source === engine.current) set('playing')
          }
          source.onended = ended
          source.onerror = fails
          const src = media('/audio/' + note.id + '.mp3')
          // A static server may omit HTTP range support. A local Blob is seekable in that case too.
          if (src.startsWith('data:') || src.startsWith('blob:')) source.src = src
          else {
            const job = new AbortController()
            loading.current = job
            fetch(src, { signal: job.signal })
              .then((res) => {
                if (!res.ok) throw Error('Missing guide')
                return res.blob()
              })
              .then((blob) => {
                if (engine.current !== source || job.signal.aborted) return
                loading.current = null
                audioURL.current = URL.createObjectURL(blob)
                source.src = audioURL.current
                if (wantsPlay.current)
                  source.play().catch((e) => {
                    if (e.name !== 'AbortError') fails()
                  })
              })
              .catch((e) => {
                if (e.name !== 'AbortError') fails()
              })
          }
        }
        wantsPlay.current = true
        source.defaultPlaybackRate = speed
        source.playbackRate = speed
        set('loading')
        if (!loading.current)
          source.play().catch((e) => {
            if (e.name !== 'AbortError') fails()
          })
      } else {
        if (!source) {
          source = new SpeechSynthesisUtterance(note.text)
          source.voice = voice
          source.lang = voice.lang
          source.onend = ended
          source.onerror = fails
          engine.current = source
          window.speechSynthesis.speak(source)
        }
        window.speechSynthesis.resume()
        set('playing')
      }
    } catch {
      fails()
    }
  }
  useEffect(() => {
    owner.current = close
    function refresh() {
      if (!note.id) choose(installedVoice())
    }
    if (!note.id) window.speechSynthesis?.addEventListener?.('voiceschanged', refresh)
    function hide() {
      if (document.hidden && release === owner.current) pause()
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      drop()
      window.speechSynthesis?.removeEventListener?.('voiceschanged', refresh)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [])
  useEffect(() => {
    if (!open) return
    function escape(e) {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopImmediatePropagation()
      close()
      trigger.current?.focus({ preventScroll: true })
    }
    window.addEventListener('keydown', escape, true)
    panel.current?.focus({ preventScroll: true })
    return () => window.removeEventListener('keydown', escape, true)
  }, [open])
  const label = canPlay ? m[0] : m[12]
  const Icon = canPlay ? Headphones : BookOpenText
  const act = active ? m[3] : status === 'ended' ? m[5] : m[4]
  return (
    <>
      <button
        type="button"
        className={'pc-audio-open' + (compact ? ' pc-audio-mini' : '')}
        aria-label={label}
        title={label + ' · ' + note.title}
        ref={trigger}
        aria-expanded={open}
        onClick={() => {
          if (open) {
            close()
            return
          }
          if (release && release !== owner.current) release()
          release = owner.current
          display(true)
          if (canPlay) start()
          else caption(true)
        }}
      >
        <Icon size={16} />
        <span>{label}</span>
      </button>
      {open &&
        createPortal(
          <aside
            ref={panel}
            tabIndex={-1}
            role="region"
            className="pc-listen"
            aria-label={m[0] + ' · ' + note.title}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <div className="pc-listen-top">
              <div className="pc-listen-info">
                <small>
                  <Icon size={14} />
                  {m[!canPlay ? 10 : note.id ? 8 : 9]}
                </small>
                <strong lang="en">{note.title}</strong>
              </div>
              {canPlay && (
                <button title={m[1]} aria-label={m[1]} aria-pressed={show} onClick={() => caption(!show)}>
                  <Captions size={20} />
                </button>
              )}
              <button
                aria-label={m[2]}
                title={m[2]}
                onClick={() => {
                  close()
                  trigger.current?.focus({ preventScroll: true })
                }}
              >
                <X size={19} />
              </button>
            </div>
            {error && <span role="status">{m[11]}</span>}
            {(show || error || !canPlay) && <p lang="en">{note.text}</p>}
            {canPlay && (
              <div className="pc-listen-row">
                <button
                  className="pc-listen-play"
                  aria-label={act}
                  title={act}
                  onClick={() => (active ? pause() : start())}
                >
                  {active ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
                </button>
                {note.id ? (
                  <>
                    <div className="pc-listen-time">
                      <input
                        type="range"
                        min="0"
                        max={duration || 0.1}
                        step=".05"
                        aria-label={m[7]}
                        aria-valuetext={format(position) + ' / ' + format(Math.ceil(duration))}
                        value={Math.min(duration, position)}
                        onChange={(e) => {
                          if (!engine.current || !duration) return
                          engine.current.currentTime = +e.target.value
                          update(+e.target.value)
                          if (status === 'ended') set('paused')
                        }}
                      />
                      <div>
                        {format(position)}
                        <span>{format(Math.ceil(duration))}</span>
                      </div>
                    </div>
                    <button
                      aria-label={m[6]}
                      title={m[6]}
                      className="pc-listen-rate"
                      onClick={() => {
                        const next = speed === 1 ? 1.25 : speed === 1.25 ? 0.85 : 1
                        rate(next)
                        if (engine.current) {
                          engine.current.defaultPlaybackRate = next
                          engine.current.playbackRate = next
                        }
                      }}
                    >
                      {speed}×
                    </button>
                  </>
                ) : (
                  <span className="pc-device">{m[9]}</span>
                )}
                <button aria-label={m[5]} title={m[5]} onClick={() => start(true)}>
                  <RotateCcw size={17} />
                </button>
              </div>
            )}
          </aside>,
          document.body,
        )}
    </>
  )
}

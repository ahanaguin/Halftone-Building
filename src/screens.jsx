import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { hasCalibration } from './calibrate.js'
import { beginIntroFlow } from './stepIntro.js'
import { useVisualSession } from './visualSession.jsx'

function AutoClip({ src, width, height, label }) {
  const videoRef = useRef(null)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return undefined
    video.muted = true
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined

    function tryPlay() {
      video.play().catch(() => {})
    }

    if (video.readyState >= 2) tryPlay()
    else video.addEventListener('canplay', tryPlay, { once: true })
    return () => video.removeEventListener('canplay', tryPlay)
  }, [])

  function togglePlay() {
    const video = videoRef.current
    if (!video) return
    if (video.paused) video.play().catch(() => {})
    else video.pause()
  }

  return (
    <video
      ref={videoRef}
      src={src}
      width={width}
      height={height}
      muted
      playsInline
      loop
      autoPlay
      preload="auto"
      aria-label={label}
      onClick={togglePlay}
    />
  )
}

function Screen({ title, lede, action, to, back, backTo }) {
  return (
    <main className="screen">
      <div className="screen-inner">
        <h1>{title}</h1>
        <p className="lede">{lede}</p>
        <div className="actions">
          <Link className="button" to={to}>
            {action}
          </Link>
          {back ? (
            <Link className="text-link" to={backTo}>
              {back}
            </Link>
          ) : null}
        </div>
      </div>
    </main>
  )
}

export const RIGHTS_NOTE =
  "Only upload music and images you own or have permission to use. You're responsible for what you create and share."

const LIQUID_MS = 620
const LIQUID_DROPS = [
  { dx: -40, dy: -16, size: 18 },
  { dx: 38, dy: -22, size: 16 },
  { dx: -24, dy: 20, size: 14 },
  { dx: 30, dy: 18, size: 15 },
  { dx: 6, dy: -30, size: 12 },
]

function LiquidStart({ to, onStart }) {
  const navigate = useNavigate()
  const wrapRef = useRef(null)
  const blobRef = useRef(null)
  const target = useRef({ x: 0.5, y: 0.5 })
  const pos = useRef({ x: 0.5, y: 0.5 })
  const hover = useRef(false)
  const [splashing, setSplashing] = useState(false)

  useEffect(() => {
    let raf = 0
    function tick() {
      pos.current.x += (target.current.x - pos.current.x) * 0.2
      pos.current.y += (target.current.y - pos.current.y) * 0.2
      const blob = blobRef.current
      if (blob) {
        const x = (pos.current.x - 0.5) * 52
        const y = (pos.current.y - 0.5) * 22
        const scale = hover.current || splashing ? 1.18 : 0.82
        blob.style.transform = `translate(${x}px, ${y}px) scale(${scale})`
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [splashing])

  function pointFrom(event) {
    const rect = wrapRef.current?.getBoundingClientRect()
    if (!rect) return
    target.current = {
      x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
    }
  }

  function go() {
    if (splashing) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    onStart?.()
    if (reduce) {
      navigate(to)
      return
    }
    setSplashing(true)
    window.setTimeout(() => navigate(to), LIQUID_MS)
  }

  return (
    <button
      ref={wrapRef}
      type="button"
      className={splashing ? 'liquid-start is-splash' : 'liquid-start'}
      onPointerEnter={(event) => {
        hover.current = true
        pointFrom(event)
      }}
      onPointerMove={pointFrom}
      onPointerLeave={() => {
        hover.current = false
        target.current = { x: 0.5, y: 0.5 }
      }}
      onClick={go}
    >
      <svg className="liquid-start-defs" width="0" height="0" aria-hidden="true">
        <defs>
          <filter id="liquid-start-goo">
            <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
              result="goo"
            />
          </filter>
        </defs>
      </svg>
      <span className="liquid-start-layer" aria-hidden="true">
        <span className="liquid-start-fill" />
        <span className="liquid-start-blob" ref={blobRef} />
        {splashing
          ? LIQUID_DROPS.map((drop, index) => (
              <span
                key={index}
                className="liquid-start-drop"
                style={{
                  width: drop.size,
                  height: drop.size,
                  '--dx': `${drop.dx}px`,
                  '--dy': `${drop.dy}px`,
                  animationDelay: `${index * 18}ms`,
                }}
              />
            ))
          : null}
      </span>
      <span className="liquid-start-label">Start now</span>
    </button>
  )
}

export function Landing() {
  const { beginNewVisual } = useVisualSession()
  return (
    <main className="screen-landing">
      <section className="landing-feature">
        <AutoClip src="/Halftone-ad.mp4?v=3" width={1440} height={864} label="Halftone promotion" />
      </section>
      <section className="landing-copy">
        <LiquidStart
          to={hasCalibration() ? '/upload' : '/calibrate'}
          onStart={() => {
            beginNewVisual()
            beginIntroFlow(!hasCalibration())
          }}
        />
        <p className="landing-note">
          Halftone is a free tool for independent musicians. We help turn your songs into animated visualizers, Spotify
          Canvas loops, and cover art, with colors and styles you choose.
        </p>
        <p className="rights-note">{RIGHTS_NOTE}</p>
      </section>
      <section className="landing-grid" aria-label="More from Halftone">
        <div className="landing-grid-card">
          <AutoClip src="/Halftone-p2.mp4?v=1" width={1920} height={1080} label="Halftone visual" />
        </div>
      </section>
    </main>
  )
}

export { PickStyle } from './StylePicker.jsx'

export { MyPalette } from './MyPalette.jsx'

export { HowItWorks } from './HowItWorks.jsx'

export function SendFeedback() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState('idle')

  async function onSubmit(event) {
    event.preventDefault()
    const feedback = message.trim()
    if (!feedback || status === 'sending') return
    setStatus('sending')
    try {
      const response = await fetch('https://formsubmit.co/ajax/ahana.guin@gmail.com', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          _subject: 'Halftone feedback',
          _template: 'box',
          name: name.trim() || 'Anonymous',
          email: email.trim() || 'not provided',
          message: feedback,
        }),
      })
      if (!response.ok) throw new Error('send failed')
      setStatus('sent')
      setName('')
      setEmail('')
      setMessage('')
    } catch {
      setStatus('error')
    }
  }

  return (
    <main className="screen-feedback">
      <div className="screen-feedback-inner">
        <h1>Send feedback</h1>
        <p className="lede">Share what would make this better.</p>
        {status === 'sent' ? (
          <p className="feedback-thanks">Thanks — your note is in.</p>
        ) : (
          <form className="feedback-form" onSubmit={onSubmit}>
            <label>
              <span>Your feedback</span>
              <textarea
                name="message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                required
                rows={7}
              />
            </label>
            <label>
              <span>
                Name <em>optional</em>
              </span>
              <input
                type="text"
                name="name"
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <label>
              <span>
                Email <em>optional</em>
              </span>
              <input
                type="email"
                name="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            {status === 'error' ? (
              <p className="feedback-error">Couldn't send just now. Try again in a moment.</p>
            ) : null}
            <button className="button" type="submit" disabled={status === 'sending' || !message.trim()}>
              {status === 'sending' ? 'Sending' : 'Send'}
            </button>
          </form>
        )}
      </div>
    </main>
  )
}

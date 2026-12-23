import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { hasCalibration } from './calibrate.js'
import { beginIntroFlow } from './stepIntro.js'
import { useVisualSession } from './visualSession.jsx'
import { Wordmark } from './Wordmark.jsx'

function AutoClip({ src, width, height }) {
  const videoRef = useRef(null)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return undefined
    video.muted = true
    video.defaultMuted = true
    video.playsInline = true
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined

    function tryPlay() {
      video.play().catch(() => {})
    }

    if (video.readyState >= 2) tryPlay()
    else video.addEventListener('canplay', tryPlay, { once: true })
    return () => video.removeEventListener('canplay', tryPlay)
  }, [])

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
      disablePictureInPicture
      aria-hidden="true"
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

export function Landing() {
  const { beginNewVisual } = useVisualSession()
  const next = hasCalibration() ? '/upload' : '/calibrate'

  return (
    <main className="screen-landing">
      <section className="landing-stage" aria-hidden="true">
        <div className="landing-split">
          <div className="landing-split-cell is-ad">
            <AutoClip src="/Halftone-ad.mp4?v=4" width={1440} height={864} />
          </div>
          <div className="landing-split-cell">
            <AutoClip src="/Halftone-p2.mp4?v=2" width={1920} height={1080} />
          </div>
        </div>
        <div className="landing-mark">
          <span className="landing-mark-logo">
            <Wordmark />
          </span>
        </div>
      </section>
      <section className="landing-copy">
        <p className="landing-note">
          Halftone is a free tool for independent musicians. We help turn your songs into animated visualizers, Spotify
          Canvas loops, and cover art, with colors and styles you choose.{' '}
          <Link
            className="landing-start"
            to={next}
            onClick={() => {
              beginNewVisual()
              beginIntroFlow(!hasCalibration())
            }}
          >
            start here
          </Link>
        </p>
        <p className="rights-note">{RIGHTS_NOTE}</p>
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

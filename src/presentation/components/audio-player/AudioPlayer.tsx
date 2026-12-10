import { useCallback, useEffect, useRef, useState } from 'react'
import { invitationAssets } from '../../../assets'
import styles from './AudioPlayer.module.scss'

type PlaybackMessage = 'blocked' | 'error' | null

function getPlaybackErrorMessage(error: unknown): Exclude<PlaybackMessage, null> {
  return error instanceof DOMException && error.name === 'NotAllowedError'
    ? 'blocked'
    : 'error'
}

function AudioPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null)
  const playbackRequest = useRef(0)
  const hasAttemptedPlayback = useRef(false)
  const [message, setMessage] = useState<PlaybackMessage>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isStarting, setIsStarting] = useState(false)

  const startPlayback = useCallback(() => {
    const audio = audioRef.current
    if (audio === null) return
    const request = ++playbackRequest.current

    setIsStarting(true)
    setMessage(null)
    void audio.play().catch((error: unknown) => {
      if (request !== playbackRequest.current || !audio.paused) return
      setIsStarting(false)
      setMessage(getPlaybackErrorMessage(error))
    })
  }, [])

  useEffect(() => {
    let previousScrollY = window.scrollY

    function handleScroll() {
      const currentScrollY = window.scrollY
      const isScrollingDown = currentScrollY > previousScrollY
      previousScrollY = currentScrollY

      if (!isScrollingDown || hasAttemptedPlayback.current) return
      hasAttemptedPlayback.current = true
      window.removeEventListener('scroll', handleScroll)
      startPlayback()
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', handleScroll)
      playbackRequest.current += 1
    }
  }, [startPlayback])

  function togglePlayback() {
    const audio = audioRef.current
    if (audio === null) return
    hasAttemptedPlayback.current = true

    if (isStarting || !audio.paused) {
      playbackRequest.current += 1
      audio.pause()
      setIsStarting(false)
      setIsPlaying(false)
      setMessage(null)
      return
    }

    startPlayback()
  }

  return (
    <aside aria-label="Música de la invitación" className={styles.player}>
      <audio
        aria-label="Reproductor de música de la invitación"
        onEnded={() => setIsPlaying(false)}
        onError={() => {
          setIsStarting(false)
          setIsPlaying(false)
          setMessage('error')
        }}
        onPause={() => {
          setIsStarting(false)
          setIsPlaying(false)
        }}
        onPlay={() => {
          setIsStarting(false)
          setIsPlaying(true)
          setMessage(null)
        }}
        preload="none"
        ref={audioRef}
        src={invitationAssets.backgroundMusic}
      >
        Tu navegador no permite reproducir este audio.
      </audio>
      <button
        aria-label={isPlaying || isStarting ? 'Pausar música' : 'Reproducir música'}
        className={styles.button}
        onClick={togglePlayback}
        title={isPlaying || isStarting ? 'Pausar música' : 'Reproducir música'}
        type="button"
      >
        <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
          <path
            d="M4 9v6h4l5 4V5L8 9H4Z"
            stroke="currentColor"
            strokeLinejoin="round"
            strokeWidth="1.8"
          />
          {isPlaying || isStarting ? (
            <path
              d="M16 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="1.8"
            />
          ) : (
            <path
              d="m16 9 5 6m0-6-5 6"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="1.8"
            />
          )}
        </svg>
      </button>
      {message === 'blocked' && (
        <p className={styles.message} role="alert">
          El navegador bloqueó la reproducción. Inténtalo de nuevo con el botón.
        </p>
      )}
      {message === 'error' && (
        <p className={styles.message} role="alert">
          No se pudo reproducir la música. Inténtalo de nuevo o recarga la página.
        </p>
      )}
    </aside>
  )
}

export default AudioPlayer

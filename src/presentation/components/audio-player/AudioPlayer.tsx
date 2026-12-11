import { useCallback, useEffect, useRef, useState } from 'react'
import { MEDIA_RESOURCES } from '../../../data/media-resources'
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
  const automaticPlaybackEnabled = useRef(true)
  const [message, setMessage] = useState<PlaybackMessage>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isStarting, setIsStarting] = useState(false)

  const startPlayback = useCallback((reportError = true) => {
    const audio = audioRef.current
    if (audio === null) return Promise.resolve(false)
    const request = ++playbackRequest.current

    setIsStarting(true)
    setMessage(null)
    return audio.play().then(
      () => true,
      (error: unknown) => {
        if (request !== playbackRequest.current || !audio.paused) return false
        setIsStarting(false)
        if (reportError) setMessage(getPlaybackErrorMessage(error))
        return false
      },
    )
  }, [])

  useEffect(() => {
    let previousScrollY = window.scrollY

    function removeAutomaticPlaybackListeners() {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('wheel', handleInteraction)
      window.removeEventListener('pointerdown', handleInteraction)
      window.removeEventListener('keydown', handleInteraction)
      window.removeEventListener('touchstart', handleInteraction)
    }

    function stopAutomaticPlayback() {
      automaticPlaybackEnabled.current = false
      removeAutomaticPlaybackListeners()
    }

    function handleInteraction(event: Event) {
      if (!automaticPlaybackEnabled.current) return
      const target = event.target
      if (target instanceof Element && target.closest(`.${styles.player}`)) return

      stopAutomaticPlayback()
      void startPlayback()
    }

    function handleScroll() {
      const currentScrollY = window.scrollY
      const isScrollingDown = currentScrollY > previousScrollY
      previousScrollY = currentScrollY

      if (!isScrollingDown || !automaticPlaybackEnabled.current) return
      stopAutomaticPlayback()
      void startPlayback()
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('wheel', handleInteraction, { passive: true })
    window.addEventListener('pointerdown', handleInteraction, { passive: true })
    window.addEventListener('keydown', handleInteraction)
    window.addEventListener('touchstart', handleInteraction, { passive: true })

    void startPlayback(false).then((started) => {
      if (started) stopAutomaticPlayback()
    })

    return () => {
      removeAutomaticPlaybackListeners()
      playbackRequest.current += 1
    }
  }, [startPlayback])

  function togglePlayback() {
    const audio = audioRef.current
    if (audio === null) return
    automaticPlaybackEnabled.current = false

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
        autoPlay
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
        preload="metadata"
        ref={audioRef}
        src={MEDIA_RESOURCES.backgroundMusic}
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

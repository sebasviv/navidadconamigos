import { useEffect, useRef, useState } from 'react'
import { animate } from 'framer-motion'
import type { SharedEventDetails } from '../../../domain/entities/event'
import AnimatedHeading from '../animated-heading/AnimatedHeading'
import FloatingParticles from '../floating-particles/FloatingParticles'
import LiveNow from './live-now/LiveNow'
import LineupSection from './lineup/LineupSection'
import { REVEAL_MUSIC_EXPERIENCE_EVENT } from './music-experience-events'
import styles from './MusicExperience.module.scss'

const GLOW_PULSE = {
  duration: 2.4,
  stagger: 0.35,
  innerBlur: 10,
  innerOpacity: 0.25,
  outerBlur: 28,
  outerOpacity: 0.4,
} as const

interface MusicExperienceProps {
  eventSchedule: SharedEventDetails['schedule']
  genres: SharedEventDetails['musicGenres']
  schedule: SharedEventDetails['musicSchedule']
}

function MusicExperience({ eventSchedule, genres, schedule }: MusicExperienceProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const genresRef = useRef<HTMLUListElement>(null)
  const [forceReveal, setForceReveal] = useState(false)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(
    () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  )

  useEffect(() => {
    const preference = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!preference) return

    function handlePreferenceChange(event: MediaQueryListEvent) {
      setPrefersReducedMotion(event.matches)
    }

    preference.addEventListener('change', handlePreferenceChange)
    return () => preference.removeEventListener('change', handlePreferenceChange)
  }, [])

  useEffect(() => {
    const section = sectionRef.current
    const list = genresRef.current
    if (prefersReducedMotion || !section || !list) return

    let animations: ReturnType<typeof animate>[] = []
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry) return

      if (!entry.isIntersecting) {
        animations.forEach((animation) => animation.pause())
        return
      }

      if (animations.length > 0) {
        animations.forEach((animation) => animation.play())
        return
      }

      animations = Array.from(list.children, (tag, index) => {
        const color = getComputedStyle(tag).getPropertyValue('--genre-glow-rgb').trim()
        const idle = `0 0 0 rgb(${color} / 0), 0 0 0 rgb(${color} / 0)`
        const glow = `0 0 ${GLOW_PULSE.innerBlur}px rgb(${color} / ${GLOW_PULSE.innerOpacity}), 0 0 ${GLOW_PULSE.outerBlur}px rgb(${color} / ${GLOW_PULSE.outerOpacity})`

        return animate(
          tag,
          { boxShadow: [idle, glow, idle] },
          {
            duration: GLOW_PULSE.duration,
            delay: index * GLOW_PULSE.stagger,
            ease: 'easeInOut',
            repeat: Infinity,
          },
        )
      })
    })

    observer.observe(section)
    return () => {
      observer.disconnect()
      animations.forEach((animation) => animation.cancel())
    }
  }, [genres, prefersReducedMotion])

  useEffect(() => {
    function handleRevealRequest() {
      setForceReveal(true)
    }

    window.addEventListener(REVEAL_MUSIC_EXPERIENCE_EVENT, handleRevealRequest)
    return () =>
      window.removeEventListener(REVEAL_MUSIC_EXPERIENCE_EVENT, handleRevealRequest)
  }, [])

  return (
    <section
      aria-labelledby="music-experience-title"
      className={styles.section}
      id="music"
      ref={sectionRef}
    >
      <FloatingParticles />
      <div className={styles.content}>
        <div className={styles.header}>
          <p className={styles.eyebrow}>DJs en vivo</p>
          <AnimatedHeading className={styles.title} id="music-experience-title">
            La música nos reúne
          </AnimatedHeading>
        </div>
        <ul className={styles.genres} ref={genresRef}>
          {genres.map((genre) => (
            <li key={genre}>{genre}</li>
          ))}
        </ul>
        <LineupSection forceReveal={forceReveal} schedule={schedule} />
        <LiveNow eventSchedule={eventSchedule} schedule={schedule} />
      </div>
    </section>
  )
}

export default MusicExperience

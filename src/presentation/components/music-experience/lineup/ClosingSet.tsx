import { motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import type { DjSet } from '../../../../domain/entities/music-schedule'
import FloatingParticles from '../../floating-particles/FloatingParticles'
import styles from './lineup.module.scss'

interface ClosingSetProps {
  revealed: boolean
  set: DjSet
}

const sectionVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.8,
      ease: [0.22, 1, 0.36, 1] as const,
      staggerChildren: 0.18,
      delayChildren: 0.18,
    },
  },
}

const detailVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.45,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  },
}

const artistVariants = {
  hidden: { opacity: 0, scale: 0.85 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: 0.7,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  },
}

const timeFormatter = new Intl.DateTimeFormat('es-CO', {
  hour: '2-digit',
  hourCycle: 'h23',
  minute: '2-digit',
  timeZone: 'America/Bogota',
})

const dayFormatter = new Intl.DateTimeFormat('es-CO', {
  day: '2-digit',
  timeZone: 'America/Bogota',
})

const monthFormatter = new Intl.DateTimeFormat('es-CO', {
  month: 'short',
  timeZone: 'America/Bogota',
})

function formatClosingDate(set: DjSet): string {
  const startDay = dayFormatter.format(new Date(set.startAt))
  const endDay = dayFormatter.format(new Date(set.endAt))
  const endMonth = monthFormatter
    .format(new Date(set.endAt))
    .replace('.', '')
    .toUpperCase()

  return `${startDay} — ${endDay} ${endMonth}`
}

function ClosingSet({ revealed, set }: ClosingSetProps) {
  const containerRef = useRef<HTMLElement>(null)
  const particleDelayRef = useRef<number | undefined>(undefined)
  const prefersReducedMotion = useReducedMotion() ?? false
  const [inView, setInView] = useState(false)
  const [particlesEnabled, setParticlesEnabled] = useState(false)
  const isVisible = revealed || prefersReducedMotion

  useEffect(() => {
    const container = containerRef.current
    if (!container || prefersReducedMotion) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry?.isIntersecting ?? false)
      },
      { threshold: 0.01 },
    )

    observer.observe(container)
    return () => observer.disconnect()
  }, [prefersReducedMotion])

  useEffect(
    () => () => {
      if (particleDelayRef.current !== undefined) {
        window.clearTimeout(particleDelayRef.current)
      }
    },
    [],
  )

  return (
    <motion.article
      animate={isVisible ? 'visible' : 'hidden'}
      aria-label={`Special Closing Set de ${set.artistName}`}
      className={styles.closingSet}
      data-in-viewport={inView ? 'true' : 'false'}
      data-revealed={isVisible ? 'true' : 'false'}
      initial={prefersReducedMotion ? false : 'hidden'}
      onAnimationComplete={() => {
        if (!isVisible || prefersReducedMotion) return

        if (particleDelayRef.current !== undefined) {
          window.clearTimeout(particleDelayRef.current)
        }
        particleDelayRef.current = window.setTimeout(
          () => setParticlesEnabled(true),
          450,
        )
      }}
      ref={containerRef}
      variants={sectionVariants}
    >
      <FloatingParticles
        className={styles.closingParticles}
        enabled={particlesEnabled}
        glowIntensity={4}
        horizontalDrift={24}
        maxOpacity={0.48}
        particleCount={26}
      />
      <motion.p className={styles.closingEyebrow} variants={detailVariants}>
        SPECIAL CLOSING SET
      </motion.p>
      <motion.h3 className={styles.closingArtist} variants={artistVariants}>
        {set.artistName}
      </motion.h3>
      <motion.div className={styles.closingDetails} variants={detailVariants}>
        <span>
          {timeFormatter.format(new Date(set.startAt))} —{' '}
          {timeFormatter.format(new Date(set.endAt))}
        </span>
        <span aria-hidden="true">·</span>
        <span>{formatClosingDate(set)}</span>
      </motion.div>
      <motion.div className={styles.closingCopy} variants={detailVariants}>
        <p>{set.description}</p>
        <span>Cierre especial · {set.specialEffects?.join(' · ')}</span>
      </motion.div>
      <motion.div
        aria-hidden="true"
        className={styles.fireworkSparkles}
        variants={detailVariants}
      >
        <span />
        <span />
        <span />
        <span />
        <span />
      </motion.div>
    </motion.article>
  )
}

export default ClosingSet

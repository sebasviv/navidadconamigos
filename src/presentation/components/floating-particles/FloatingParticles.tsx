import { motion, useReducedMotion } from 'framer-motion'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import styles from './FloatingParticles.module.scss'
import { FLOATING_PARTICLES_DEFAULTS } from './floating-particles.config'

export type ParticleDirection = 'up' | 'down'

export interface FloatingParticlesProps {
  particleCount?: number
  colors?: readonly string[]
  minSize?: number
  maxSize?: number
  minDuration?: number
  maxDuration?: number
  maxOpacity?: number
  horizontalDrift?: number
  glowIntensity?: number
  direction?: ParticleDirection
  enabled?: boolean
  className?: string
}

type ParticleStyle = CSSProperties & {
  '--particle-drift': string
  '--particle-max-opacity': number
}

interface Particle {
  key: string
  style: ParticleStyle
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min)
}

function createParticles(
  particleCount: number,
  colors: readonly string[],
  minSize: number,
  maxSize: number,
  minDuration: number,
  maxDuration: number,
  maxOpacity: number,
  horizontalDrift: number,
  glowIntensity: number,
): Particle[] {
  const resolvedCount = Math.max(
    0,
    Math.min(FLOATING_PARTICLES_DEFAULTS.maxParticleCount, Math.floor(particleCount)),
  )
  const sizeFloor = Math.max(0.5, Math.min(minSize, maxSize))
  const sizeCeiling = Math.max(sizeFloor, Math.max(minSize, maxSize))
  const durationFloor = Math.max(0.5, Math.min(minDuration, maxDuration))
  const durationCeiling = Math.max(durationFloor, Math.max(minDuration, maxDuration))
  const opacityCeiling = Math.max(
    FLOATING_PARTICLES_DEFAULTS.minOpacity,
    Math.min(1, maxOpacity),
  )
  const availableColors =
    colors.length > 0 ? colors : FLOATING_PARTICLES_DEFAULTS.colors

  return Array.from({ length: resolvedCount }, (_, index) => {
    const duration = randomBetween(durationFloor, durationCeiling)
    const size = randomBetween(sizeFloor, sizeCeiling)
    const color =
      availableColors[Math.floor(randomBetween(0, availableColors.length))] ??
      FLOATING_PARTICLES_DEFAULTS.colors[0]
    const glow = randomBetween(2, Math.max(2, glowIntensity))

    return {
      key: `particle-${index}`,
      style: {
        left: `${randomBetween(1, 99)}%`,
        width: `${size}px`,
        height: `${size}px`,
        backgroundColor: color,
        boxShadow: `0 0 ${glow}px ${color}`,
        animationDelay: `${-randomBetween(0, duration)}s`,
        animationDuration: `${duration}s`,
        transform: 'translate3d(0, 0, 0)',
        '--particle-drift': `${randomBetween(
          -Math.abs(horizontalDrift),
          Math.abs(horizontalDrift),
        )}px`,
        '--particle-max-opacity': randomBetween(
          FLOATING_PARTICLES_DEFAULTS.minOpacity,
          opacityCeiling,
        ),
      } as ParticleStyle,
    }
  })
}

function FloatingParticles({
  particleCount = FLOATING_PARTICLES_DEFAULTS.particleCount,
  colors = FLOATING_PARTICLES_DEFAULTS.colors,
  minSize = FLOATING_PARTICLES_DEFAULTS.minSize,
  maxSize = FLOATING_PARTICLES_DEFAULTS.maxSize,
  minDuration = FLOATING_PARTICLES_DEFAULTS.minDuration,
  maxDuration = FLOATING_PARTICLES_DEFAULTS.maxDuration,
  maxOpacity = FLOATING_PARTICLES_DEFAULTS.maxOpacity,
  horizontalDrift = FLOATING_PARTICLES_DEFAULTS.horizontalDrift,
  glowIntensity = FLOATING_PARTICLES_DEFAULTS.glowIntensity,
  direction = FLOATING_PARTICLES_DEFAULTS.direction,
  enabled = true,
  className,
}: FloatingParticlesProps) {
  const layerRef = useRef<HTMLDivElement>(null)
  const prefersReducedMotion = useReducedMotion() ?? false
  const [inView, setInView] = useState(() => !('IntersectionObserver' in window))
  const [pageVisible, setPageVisible] = useState(
    () => document.visibilityState === 'visible',
  )
  const colorKey = colors.join('\u001f')
  const particles = useMemo(
    () =>
      createParticles(
        particleCount,
        colorKey.split('\u001f'),
        minSize,
        maxSize,
        minDuration,
        maxDuration,
        maxOpacity,
        horizontalDrift,
        glowIntensity,
      ),
    [
      colorKey,
      glowIntensity,
      horizontalDrift,
      maxDuration,
      maxOpacity,
      maxSize,
      minDuration,
      minSize,
      particleCount,
    ],
  )

  useEffect(() => {
    const layer = layerRef.current
    if (!layer || prefersReducedMotion || !('IntersectionObserver' in window)) {
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry?.isIntersecting ?? false)
      },
      { threshold: 0.01 },
    )

    observer.observe(layer)
    return () => observer.disconnect()
  }, [prefersReducedMotion])

  useEffect(() => {
    function handleVisibilityChange() {
      setPageVisible(document.visibilityState === 'visible')
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () =>
      document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [])

  useEffect(() => {
    const layer = layerRef.current
    if (!layer || prefersReducedMotion) return

    function updateTravelDistance() {
      const measuredHeight = layer?.getBoundingClientRect().height ?? 0
      const distance = measuredHeight || layer?.clientHeight || window.innerHeight || 0
      layer?.style.setProperty('--particle-rise', `${-(distance + 12)}px`)
      layer?.style.setProperty('--particle-fall', `${distance + 12}px`)
    }

    updateTravelDistance()

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateTravelDistance)
      observer.observe(layer)
      return () => observer.disconnect()
    }

    window.addEventListener('resize', updateTravelDistance)
    return () => window.removeEventListener('resize', updateTravelDistance)
  }, [prefersReducedMotion])

  if (prefersReducedMotion) return null

  const isActive = enabled && inView && pageVisible

  return (
    <motion.div
      animate={{ opacity: enabled ? 1 : 0 }}
      aria-hidden="true"
      className={[styles.layer, className].filter(Boolean).join(' ')}
      data-active={isActive ? 'true' : 'false'}
      data-direction={direction}
      initial={enabled ? false : { opacity: 0 }}
      ref={layerRef}
      transition={{
        delay: enabled ? FLOATING_PARTICLES_DEFAULTS.entryDelay : 0,
        duration: FLOATING_PARTICLES_DEFAULTS.entryDuration,
      }}
    >
      {particles.map(({ key, style }) => (
        <span className={styles.particle} key={key} style={style} />
      ))}
    </motion.div>
  )
}

export default FloatingParticles

import { animate, motion, useInView, useMotionValue } from 'framer-motion'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import type { Brand } from '../../../data/experience-content'
import styles from './BrandMarquee.module.scss'

interface BrandMarqueeProps {
  items: readonly Brand[]
  speed?: number
  direction?: 'left' | 'right'
  gap?: { mobile: number; desktop: number }
  pauseOnHover?: boolean
  edgeFade?: boolean
  className?: string
}

const DEFAULTS = {
  speed: 35,
  direction: 'left',
  gap: { mobile: 40, desktop: 64 },
  pauseOnHover: true,
  edgeFade: true,
} as const

function BrandMarquee({
  items,
  speed = DEFAULTS.speed,
  direction = DEFAULTS.direction,
  gap = DEFAULTS.gap,
  pauseOnHover = DEFAULTS.pauseOnHover,
  edgeFade = DEFAULTS.edgeFade,
  className,
}: BrandMarqueeProps) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const sequenceRef = useRef<HTMLUListElement>(null)
  const animationRef = useRef<ReturnType<typeof animate> | null>(null)
  const phaseRef = useRef(0)
  const x = useMotionValue(0)
  const inView = useInView(viewportRef)
  const [dimensions, setDimensions] = useState({ sequence: 0, viewport: 0 })
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  )

  useEffect(() => {
    const preference = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!preference) return
    const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches)
    preference.addEventListener('change', onChange)
    return () => preference.removeEventListener('change', onChange)
  }, [])

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    const sequence = sequenceRef.current
    if (!viewport || !sequence || reducedMotion) return

    const measure = () => {
      const next = {
        sequence: sequence.getBoundingClientRect().width,
        viewport: viewport.getBoundingClientRect().width,
      }
      setDimensions((previous) =>
        previous.sequence === next.sequence && previous.viewport === next.viewport
          ? previous
          : next,
      )
    }
    measure()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure)
      return () => window.removeEventListener('resize', measure)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(viewport)
    observer.observe(sequence)
    return () => observer.disconnect()
  }, [items, reducedMotion, gap.mobile, gap.desktop])

  useEffect(() => {
    const width = dimensions.sequence
    if (reducedMotion || width <= 0 || speed <= 0) return

    const duration = width / speed
    const animation = animate(x, direction === 'left' ? [0, -width] : [-width, 0], {
      duration,
      ease: 'linear',
      repeat: Infinity,
      autoplay: false,
    })
    animation.time = phaseRef.current * duration
    animationRef.current = animation

    return () => {
      phaseRef.current = (animation.time % duration) / duration
      animation.stop()
      animationRef.current = null
    }
  }, [dimensions.sequence, direction, reducedMotion, speed, x])

  useEffect(() => {
    const animation = animationRef.current
    if (!animation) return
    if (inView && !hovered && !focused) animation.play()
    else animation.pause()
  }, [
    inView,
    hovered,
    focused,
    dimensions.sequence,
    direction,
    reducedMotion,
    speed,
  ])

  const copies = dimensions.sequence
    ? Math.max(2, Math.ceil(dimensions.viewport / dimensions.sequence) + 1)
    : 2
  const variables = {
    '--gap-mobile': `${gap.mobile}px`,
    '--gap-desktop': `${gap.desktop}px`,
  } as CSSProperties

  function focusBrand(element: HTMLElement) {
    setFocused(true)
    const animation = animationRef.current
    const viewport = viewportRef.current
    if (!animation || !viewport || !dimensions.sequence) return
    animation.pause()
    const offset = element.offsetLeft
    const target = Math.min(
      0,
      Math.max(
        -dimensions.sequence,
        viewport.clientWidth / 2 - offset - element.offsetWidth / 2,
      ),
    )
    const progress =
      direction === 'left'
        ? -target / dimensions.sequence
        : 1 + target / dimensions.sequence
    animation.time = progress * (dimensions.sequence / speed)
  }

  if (items.length === 0) return null

  return (
    <div
      className={[styles.marquee, className].filter(Boolean).join(' ')}
      style={variables}
    >
      <div
        className={[styles.viewport, edgeFade && !reducedMotion && styles.fade]
          .filter(Boolean)
          .join(' ')}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
        }}
        onMouseEnter={() => {
          if (
            pauseOnHover &&
            window.matchMedia('(hover: hover) and (pointer: fine)').matches
          )
            setHovered(true)
        }}
        onMouseLeave={() => setHovered(false)}
        ref={viewportRef}
      >
        <motion.div className={styles.track} style={reducedMotion ? undefined : { x }}>
          {Array.from({ length: reducedMotion ? 1 : copies }, (_, copy) => (
            <ul
              aria-hidden={copy > 0 ? true : undefined}
              className={styles.sequence}
              key={copy}
              ref={copy === 0 ? sequenceRef : undefined}
            >
              {items.map((item) => {
                const logo = (
                  <img
                    alt={`Logotipo de ${item.name}`}
                    decoding="async"
                    loading="lazy"
                    src={item.logo}
                    style={
                      item.logoCropAspectRatio
                        ? { aspectRatio: item.logoCropAspectRatio, objectFit: 'cover' }
                        : undefined
                    }
                  />
                )
                const itemStyle = item.width
                  ? ({
                      '--width-mobile': `${item.width.mobile}px`,
                      '--width-desktop': `${item.width.desktop}px`,
                    } as CSSProperties)
                  : undefined
                return (
                  <li className={styles.item} key={item.name} style={itemStyle}>
                    {item.url ? (
                      <a
                        className={[
                          styles.logo,
                          item.lightBackground && styles.lightBackground,
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        href={item.url}
                        onFocus={(event) =>
                          focusBrand(event.currentTarget.parentElement!)
                        }
                        rel="noopener noreferrer"
                        tabIndex={copy > 0 ? -1 : undefined}
                        target="_blank"
                      >
                        {logo}
                      </a>
                    ) : (
                      <span
                        className={[
                          styles.logo,
                          item.lightBackground && styles.lightBackground,
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        {logo}
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          ))}
        </motion.div>
      </div>
    </div>
  )
}

export default BrandMarquee

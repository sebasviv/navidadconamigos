import { animate, motion, useReducedMotion } from 'framer-motion'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import styles from './CinematicImage.module.scss'

const EDITORIAL_EASING = [0.22, 1, 0.36, 1] as const

interface CinematicImageProps {
  alt: string
  src: string
}

interface EditorialFrameProps {
  children: ReactNode
  reducedMotion: boolean
}

interface SecondaryFrameProps {
  reducedMotion: boolean
  reveal: boolean
  onComplete: () => void
}

interface ImageMaskProps {
  children: ReactNode
  reducedMotion: boolean
  onComplete: () => void
}

interface AnimatedImageProps {
  active: boolean
  alt: string
  enabled: boolean
  reducedMotion: boolean
  src: string
}

function EditorialFrame({ children, reducedMotion }: EditorialFrameProps) {
  return (
    <motion.div
      animate={{ opacity: 1 }}
      className={styles.editorialFrame}
      data-cinematic-layer="editorial-frame"
      initial={reducedMotion ? false : { opacity: 0 }}
      transition={{
        delay: reducedMotion ? 0 : 0.35,
        duration: reducedMotion ? 0 : 0.4,
        ease: 'easeOut',
      }}
    >
      {children}
    </motion.div>
  )
}

function SecondaryFrame({ reducedMotion, reveal, onComplete }: SecondaryFrameProps) {
  return (
    <motion.div
      animate={{ opacity: reveal || reducedMotion ? 1 : 0 }}
      aria-hidden="true"
      className={styles.secondaryFrame}
      data-cinematic-layer="secondary-frame"
      initial={reducedMotion ? false : { opacity: 0 }}
      onAnimationComplete={() => {
        if (reveal || reducedMotion) onComplete()
      }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
    />
  )
}

function ImageMask({ children, reducedMotion, onComplete }: ImageMaskProps) {
  return (
    <motion.div
      animate={
        reducedMotion ? { clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 } : 'visible'
      }
      className={styles.imageMask}
      data-cinematic-layer="image-mask"
      initial={reducedMotion ? false : { clipPath: 'inset(0% 50% 0% 50%)', opacity: 1 }}
      onAnimationComplete={onComplete}
      variants={{
        visible: {
          clipPath: 'inset(0% 0% 0% 0%)',
          opacity: 1,
          transition: {
            delay: 0.72,
            duration: 1.3,
            ease: EDITORIAL_EASING,
          },
        },
      }}
    >
      {children}
    </motion.div>
  )
}

function AnimatedImage({
  active,
  alt,
  enabled,
  reducedMotion,
  src,
}: AnimatedImageProps) {
  const imageRef = useRef<HTMLImageElement>(null)
  const animationRef = useRef<ReturnType<typeof animate> | null>(null)

  useEffect(() => {
    const image = imageRef.current
    if (!image || !enabled || reducedMotion) return

    const animation = animate(
      image,
      {
        scale: [1, 1.07, 1],
        x: ['0%', '-1%', '0%'],
        y: ['0%', '0.5%', '0%'],
      },
      {
        autoplay: false,
        duration: 16,
        ease: 'easeInOut',
        repeat: Infinity,
      },
    )
    animationRef.current = animation

    return () => {
      animation.cancel()
      animationRef.current = null
    }
  }, [enabled, reducedMotion])

  useEffect(() => {
    const animation = animationRef.current
    if (!animation) return

    if (active) animation.play()
    else animation.pause()
  }, [active, enabled, reducedMotion])

  return (
    <motion.img
      alt={alt}
      className={styles.animatedImage}
      data-cinematic-layer="animated-image"
      decoding="async"
      fetchPriority="high"
      height={1024}
      ref={imageRef}
      src={src}
      width={1536}
    />
  )
}

function CinematicImage({ alt, src }: CinematicImageProps) {
  const frameRef = useRef<HTMLDivElement>(null)
  const reducedMotion = useReducedMotion() ?? false
  const [splitComplete, setSplitComplete] = useState(false)
  const [ambientReady, setAmbientReady] = useState(false)
  const [inView, setInView] = useState(() => !('IntersectionObserver' in window))
  const [pageVisible, setPageVisible] = useState(
    () => document.visibilityState === 'visible',
  )
  const handleSplitComplete = useCallback(() => setSplitComplete(true), [])
  const handleSecondaryComplete = useCallback(() => setAmbientReady(true), [])

  useEffect(() => {
    const frame = frameRef.current
    if (!frame || !('IntersectionObserver' in window)) return

    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry?.isIntersecting ?? false),
      { threshold: 0.01 },
    )
    observer.observe(frame)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    function handleVisibilityChange() {
      setPageVisible(document.visibilityState === 'visible')
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () =>
      document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [])

  return (
    <div className={styles.heroImage} data-cinematic-image ref={frameRef}>
      <SecondaryFrame
        onComplete={handleSecondaryComplete}
        reducedMotion={reducedMotion}
        reveal={splitComplete}
      />
      <EditorialFrame reducedMotion={reducedMotion}>
        <ImageMask onComplete={handleSplitComplete} reducedMotion={reducedMotion}>
          <AnimatedImage
            active={ambientReady && inView && pageVisible}
            alt={alt}
            enabled={ambientReady}
            reducedMotion={reducedMotion}
            src={src}
          />
        </ImageMask>
      </EditorialFrame>
    </div>
  )
}

export default CinematicImage

import { animate, motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import type { ComponentPropsWithoutRef, PointerEvent } from 'react'
import { getTiltPosition } from './get-tilt-position'
import styles from './DressCode.module.scss'

const TILT = {
  perspective: 800,
  maxRotation: 10,
  ambientX: 0.7,
  ambientY: 0.3,
  ambientScale: 1.02,
  hoverScale: 1.03,
  duration: 5,
  stagger: 0.8,
  settleDuration: 0.6,
  spring: { stiffness: 150, damping: 28, mass: 1 },
} as const

interface TiltPhotoProps extends ComponentPropsWithoutRef<'img'> {
  direction: 1 | -1
  index: number
  isVisible: boolean
  reducedMotion: boolean
}

function TiltPhoto({
  direction,
  index,
  isVisible,
  reducedMotion,
  ...imageProps
}: TiltPhotoProps) {
  const frameRef = useRef<HTMLDivElement>(null)
  const returnTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const stopAmbient = useRef<(() => void) | null>(null)
  const [interacting, setInteracting] = useState(false)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const scaleTarget = useMotionValue(1)
  const rotateYTarget = useTransform(x, [-1, 1], [-TILT.maxRotation, TILT.maxRotation])
  const rotateXTarget = useTransform(y, [-1, 1], [TILT.maxRotation, -TILT.maxRotation])
  const rotateY = useSpring(rotateYTarget, TILT.spring)
  const rotateX = useSpring(rotateXTarget, TILT.spring)
  const scale = useSpring(scaleTarget, TILT.spring)
  const lightOpacity = useTransform(rotateY, [-10, 0, 10], [0.35, 0.1, 0.35])
  const lightX = useTransform(rotateY, [-10, 10], ['-10%', '10%'])
  const shadowOpacity = useTransform(rotateX, [-10, 0, 10], [0.18, 0.1, 0.24])

  useEffect(
    () => () => {
      if (returnTimer.current !== null) clearTimeout(returnTimer.current)
    },
    [],
  )

  useEffect(() => {
    if (!isVisible || reducedMotion) {
      x.jump(0)
      y.jump(0)
      scaleTarget.jump(1)
      rotateX.jump(0)
      rotateY.jump(0)
      scale.jump(1)
      return
    }

    if (interacting) return

    let cancelled = false
    const transition = {
      duration: TILT.settleDuration,
      delay: index * TILT.stagger,
      ease: 'easeInOut' as const,
    }
    const controls = [
      animate(x, -TILT.ambientX * direction, transition),
      animate(y, TILT.ambientY * direction, transition),
      animate(scaleTarget, 1, transition),
    ]

    void Promise.all(controls).then(() => {
      if (cancelled) return
      const loop = {
        duration: TILT.duration,
        repeat: Infinity,
        ease: 'easeInOut' as const,
      }
      controls.push(
        animate(
          x,
          [
            -TILT.ambientX * direction,
            TILT.ambientX * direction,
            -TILT.ambientX * direction,
          ],
          loop,
        ),
        animate(
          y,
          [
            TILT.ambientY * direction,
            -TILT.ambientY * direction,
            TILT.ambientY * direction,
          ],
          loop,
        ),
        animate(scaleTarget, [1, TILT.ambientScale, 1], loop),
      )
    })

    function stop() {
      cancelled = true
      controls.forEach((control) => control.stop())
      if (stopAmbient.current === stop) stopAmbient.current = null
    }

    stopAmbient.current = stop
    return stop
  }, [
    direction,
    index,
    interacting,
    isVisible,
    reducedMotion,
    rotateX,
    rotateY,
    scale,
    scaleTarget,
    x,
    y,
  ])

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (
      !isVisible ||
      reducedMotion ||
      event.pointerType === 'touch' ||
      !window.matchMedia('(any-hover: hover) and (any-pointer: fine)').matches
    ) {
      return
    }

    const bounds = frameRef.current?.getBoundingClientRect()
    if (!bounds) return
    const position = getTiltPosition(event.clientX, event.clientY, bounds)
    if (returnTimer.current !== null) {
      clearTimeout(returnTimer.current)
      returnTimer.current = null
    }
    if (!interacting) {
      stopAmbient.current?.()
      setInteracting(true)
    }
    x.set(position.x)
    y.set(position.y)
    scaleTarget.set(TILT.hoverScale)
  }

  function handlePointerLeave() {
    if (!interacting) return
    x.set(0)
    y.set(0)
    scaleTarget.set(1)
    if (returnTimer.current !== null) clearTimeout(returnTimer.current)
    returnTimer.current = setTimeout(() => {
      setInteracting(false)
      returnTimer.current = null
    }, TILT.settleDuration * 1000)
  }

  return (
    <div
      ref={frameRef}
      className={styles.photoFrame}
      onPointerLeave={handlePointerLeave}
      onPointerMove={handlePointerMove}
    >
      <motion.div
        className={styles.photo}
        style={{ transformPerspective: TILT.perspective, rotateX, rotateY, scale }}
      >
        <img {...imageProps} />
        <motion.span
          aria-hidden="true"
          className={styles.photoLight}
          style={{ opacity: lightOpacity, x: lightX }}
        />
        <motion.span
          aria-hidden="true"
          className={styles.photoShadow}
          style={{ opacity: shadowOpacity }}
        />
      </motion.div>
    </div>
  )
}

export default TiltPhoto

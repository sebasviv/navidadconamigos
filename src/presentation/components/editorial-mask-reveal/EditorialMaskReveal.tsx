import { motion, useAnimationControls, useReducedMotion } from 'framer-motion'
import { useEffect, type ReactNode } from 'react'
import styles from './EditorialMaskReveal.module.scss'

const DEFAULT_EASING = [0.22, 1, 0.36, 1] as const

interface EditorialMaskRevealProps {
  children: ReactNode
  duration?: number
  delay?: number
  offsetY?: string
  easing?: readonly [number, number, number, number]
  className?: string
  dataLine?: number
  trigger?: boolean
  once?: boolean
}

function EditorialMaskReveal({
  children,
  duration = 0.85,
  delay = 0,
  offsetY = '110%',
  easing = DEFAULT_EASING,
  className,
  dataLine,
  trigger,
  once = true,
}: EditorialMaskRevealProps) {
  const prefersReducedMotion = useReducedMotion()
  const controls = useAnimationControls()

  const variants = {
    hidden: {
      opacity: 0,
      y: offsetY,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration,
        delay,
        ease: easing,
      },
    },
  }

  useEffect(() => {
    if (prefersReducedMotion) {
      void controls.start('visible')
      return
    }
    if (trigger === true) {
      void controls.start('visible')
    } else if (trigger === false && !once) {
      void controls.start('hidden')
    }
  }, [controls, once, prefersReducedMotion, trigger])

  const animationProps = trigger === undefined ? {} : { animate: controls }

  return (
    <span className={styles.mask}>
      <motion.span
        {...animationProps}
        className={`${styles.content}${className ? ` ${className}` : ''}`}
        data-line={dataLine}
        initial={prefersReducedMotion ? false : 'hidden'}
        variants={variants}
      >
        {children}
      </motion.span>
    </span>
  )
}

export default EditorialMaskReveal

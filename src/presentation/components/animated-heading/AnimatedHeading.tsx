import { motion, useReducedMotion } from 'framer-motion'
import type { ComponentPropsWithoutRef } from 'react'

interface AnimatedHeadingProps extends Pick<
  ComponentPropsWithoutRef<'h2'>,
  'children' | 'className' | 'id'
> {
  level?: 2 | 3
  inView?: boolean
  delay?: number
}

function AnimatedHeading({
  level = 2,
  inView,
  delay = 0,
  ...props
}: AnimatedHeadingProps) {
  const prefersReducedMotion = useReducedMotion()
  const Heading = level === 2 ? motion.h2 : motion.h3

  return (
    <Heading
      {...props}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
      animate={
        prefersReducedMotion || inView === undefined
          ? undefined
          : inView
            ? { opacity: 1, y: 0 }
            : { opacity: 0, y: 20 }
      }
      whileInView={
        prefersReducedMotion || inView !== undefined ? undefined : { opacity: 1, y: 0 }
      }
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.55, delay, ease: 'easeOut' }}
    />
  )
}

export default AnimatedHeading

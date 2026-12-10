import { motion, stagger, useReducedMotion } from 'framer-motion'
import {
  Children,
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from 'react'
import styles from './WordReveal.module.scss'

interface WordRevealProps {
  text?: string
  children?: ReactNode
  duration?: number
  staggerDelay?: number
  initialOpacity?: number
  delay?: number
  viewportAmount?: number
  once?: boolean
  inView?: boolean
  className?: string
  as?: 'p' | 'div' | 'span' | 'li' | 'blockquote' | 'figcaption' | 'section' | 'article'
}

function countWords(content: ReactNode): number {
  let count = 0
  Children.forEach(content, (child) => {
    if (typeof child === 'string' || typeof child === 'number') {
      count += (String(child).match(/\S+/gu) ?? []).length
    } else if (isValidElement<{ children?: ReactNode }>(child)) {
      count += countWords(child.props.children)
    }
  })
  return count
}

function WordReveal({
  text,
  children,
  duration = 0.45,
  staggerDelay = 0.035,
  initialOpacity = 0.15,
  delay = 0.2,
  viewportAmount = 0.2,
  once = true,
  inView,
  className,
  as = 'p',
}: WordRevealProps) {
  const prefersReducedMotion = useReducedMotion()
  const Container = motion[as]
  const content = text ?? children
  const wordCount = countWords(content)
  const adjustedStagger =
    wordCount > 1
      ? Math.min(staggerDelay, Math.max(0, 1.5 - delay - duration) / (wordCount - 1))
      : 0
  const wordDelay = stagger(adjustedStagger, { startDelay: delay })
  const wordVariants = {
    hidden: { opacity: initialOpacity },
    visible: (index: number) => ({
      opacity: 1,
      transition: {
        duration,
        delay: wordDelay(index, wordCount),
        ease: 'easeOut' as const,
      },
    }),
  }
  let wordIndex = 0

  function renderWords(nodes: ReactNode): ReactNode {
    return Children.map(nodes, (node) => {
      if (typeof node === 'string' || typeof node === 'number') {
        return String(node)
          .split(/(\s+)/u)
          .map((part, index) => {
            if (!part || /^\s+$/u.test(part)) return part
            const currentIndex = wordIndex++
            return (
              <motion.span
                className={styles.word}
                custom={currentIndex}
                key={index}
                variants={wordVariants}
              >
                {part}
              </motion.span>
            )
          })
      }

      if (isValidElement<{ children?: ReactNode }>(node)) {
        const element: ReactElement<{ children?: ReactNode }> = node
        return cloneElement(element, undefined, renderWords(element.props.children))
      }

      return node
    })
  }

  return (
    <Container
      className={className}
      initial={prefersReducedMotion ? false : 'hidden'}
      animate={
        prefersReducedMotion || inView === undefined
          ? undefined
          : inView
            ? 'visible'
            : 'hidden'
      }
      whileInView={prefersReducedMotion || inView !== undefined ? undefined : 'visible'}
      viewport={{ once, amount: viewportAmount }}
    >
      {prefersReducedMotion ? content : renderWords(content)}
    </Container>
  )
}

export default WordReveal

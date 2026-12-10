import { motion, useInView, useReducedMotion } from 'framer-motion'
import { useRef } from 'react'
import { DEVELOPER_CREDIT } from '../../../data/experience-content'
import AnimatedHeading from '../animated-heading/AnimatedHeading'
import WordReveal from '../word-reveal/WordReveal'
import styles from './Footer.module.scss'

function AvorelCoreSignature() {
  const sectionRef = useRef<HTMLElement>(null)
  const inView = useInView(sectionRef, { once: true, amount: 0.2 })
  const reducedMotion = useReducedMotion()

  return (
    <section
      aria-labelledby="signature-title"
      className={styles.signature}
      ref={sectionRef}
    >
      <motion.p
        className={styles.eyebrow}
        initial={reducedMotion ? false : { opacity: 0, y: 8 }}
        animate={reducedMotion || inView ? { opacity: 1, y: 0 } : undefined}
        transition={{ duration: reducedMotion ? 0 : 0.5 }}
      >
        BEHIND THE EXPERIENCE
      </motion.p>
      <AnimatedHeading
        className={styles.signatureTitle}
        id="signature-title"
        inView={inView}
        delay={0.15}
      >
        ¿Te gustó esta invitación?
      </AnimatedHeading>
      <WordReveal
        className={styles.description}
        text="Podemos crear algo igual de especial para ti."
        inView={inView}
        delay={0.3}
      />
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 10 }}
        animate={reducedMotion || inView ? { opacity: 1, y: 0 } : undefined}
        transition={{
          duration: reducedMotion ? 0 : 0.6,
          delay: reducedMotion ? 0 : 0.45,
        }}
      >
        <a
          className={styles.cta}
          href={DEVELOPER_CREDIT.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          <span className={styles.ctaText}>Descubre Avorel Core</span>
          <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
            <path
              d="M7 17 17 7M7 7h10v10"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.8"
            />
          </svg>
          <span className={styles.visuallyHidden}> (se abre en una nueva pestaña)</span>
        </a>
      </motion.div>
    </section>
  )
}

export default AvorelCoreSignature

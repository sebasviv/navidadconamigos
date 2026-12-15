import { motion, useReducedMotion } from 'framer-motion'
import { ACCESS_PASS_GUIDE } from '../../../data/access-pass-guide'
import styles from './AccessPassGuide.module.scss'

interface AccessPassGuideProps {
  readonly eventId: 1 | 2
}

type GuideIcon = (typeof ACCESS_PASS_GUIDE)[number]['icon']

function Icon({ name }: { readonly name: GuideIcon }) {
  if (name === 'refresh') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M20 7v5h-5" />
        <path d="M18.5 15a7 7 0 1 1-.6-7.9L20 12" />
      </svg>
    )
  }

  if (name === 'ticket-check') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M4 7a2 2 0 0 0 0 4v6h13v-2a2 2 0 0 1 0-4V5H4Z" />
        <path d="m9 11 2 2 4-4" />
      </svg>
    )
  }

  if (name === 'fingerprint') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M8 12a4 4 0 0 1 8 0c0 4-1.5 7-3 9" />
        <path d="M5 12a7 7 0 0 1 14 0c0 3-.8 6-2 8M3 9a10 10 0 0 1 18 0" />
        <path d="M9 21c1.2-2 2-4.6 2-8" />
      </svg>
    )
  }

  if (name === 'download') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M12 3v12m-5-5 5 5 5-5M4 20h16" />
      </svg>
    )
  }

  if (name === 'id-card') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <rect height="16" rx="2" width="20" x="2" y="4" />
        <circle cx="8" cy="10" r="2" />
        <path d="M5.5 16c.6-1.6 1.4-2.4 2.5-2.4s1.9.8 2.5 2.4M14 9h5m-5 4h5" />
      </svg>
    )
  }

  if (name === 'scan-line') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M4 9V5h4m8 0h4v4m0 6v4h-4M8 19H4v-4M2 12h20" />
      </svg>
    )
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path d="M20 11.5a8 8 0 0 1-8.5 8A9 9 0 0 1 7 18l-4 1 1.2-3.8A8 8 0 1 1 20 11.5Z" />
      <path d="M8 12h.01M12 12h.01M16 12h.01" />
    </svg>
  )
}

function AccessPassGuide({ eventId }: AccessPassGuideProps) {
  const prefersReducedMotion = useReducedMotion()
  const transition = {
    duration: prefersReducedMotion ? 0 : 0.45,
    ease: [0.22, 1, 0.36, 1] as const,
  }
  const reveal = {
    hidden: { opacity: 0, y: 16 },
    visible: { opacity: 1, y: 0 },
  }

  return (
    <motion.section
      aria-labelledby="access-pass-guide-title"
      className={styles.guide}
      data-event-id={eventId}
      initial={prefersReducedMotion ? false : 'hidden'}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: prefersReducedMotion ? 0 : 0.08,
          },
        },
      }}
      viewport={{ once: true, amount: 0.1 }}
      whileInView="visible"
    >
      <motion.p className={styles.eyebrow} transition={transition} variants={reveal}>
        GOOD TO KNOW
      </motion.p>
      <motion.h3
        className={styles.title}
        id="access-pass-guide-title"
        transition={transition}
        variants={reveal}
      >
        Todo sobre
        <span>tu entrada.</span>
      </motion.h3>
      <motion.ul
        className={styles.items}
        variants={{
          hidden: {},
          visible: {
            transition: {
              staggerChildren: prefersReducedMotion ? 0 : 0.08,
            },
          },
        }}
      >
        {ACCESS_PASS_GUIDE.map((item) => (
          <motion.li
            className={styles.item}
            key={item.title}
            transition={transition}
            variants={reveal}
          >
            <span className={styles.icon}>
              <Icon name={item.icon} />
            </span>
            <div className={styles.copy}>
              <h4>{item.title}</h4>
              <p>{item.description}</p>
            </div>
          </motion.li>
        ))}
      </motion.ul>
      <motion.p className={styles.closing} transition={transition} variants={reveal}>
        Menos tiempo en la entrada, más tiempo en la pista de baile.
      </motion.p>
    </motion.section>
  )
}

export default AccessPassGuide

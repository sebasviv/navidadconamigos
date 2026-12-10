import { motion, useReducedMotion } from 'framer-motion'
import { useState } from 'react'
import FloatingParticles from '../floating-particles/FloatingParticles'
import styles from './PersonalizedInvitation.module.scss'

interface PersonalizedInvitationProps {
  guestName: string | null
}

function PersonalizedInvitation({ guestName }: PersonalizedInvitationProps) {
  const [particlesEnabled, setParticlesEnabled] = useState(false)
  const prefersReducedMotion = useReducedMotion()

  return (
    <motion.section
      aria-labelledby="personalized-invitation-title"
      className={styles.section}
      id="personalized-invitation"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.45 }}
      animate={{ opacity: 1, y: 0 }}
      onAnimationComplete={() => setParticlesEnabled(true)}
    >
      <FloatingParticles
        enabled={particlesEnabled}
        maxOpacity={0.5}
        particleCount={28}
      />
      <div className={styles.invitation}>
        <p className={styles.eyebrow}>INVITACIÓN ESPECIAL PARA</p>
        <h2 className={styles.name} id="personalized-invitation-title">
          {guestName ?? 'TE ESPERAMOS'}
        </h2>
        <p className={styles.message}>
          {guestName
            ? 'Esta Navidad no sería lo mismo sin ti.'
            : 'Una celebración especial para compartir entre amigos.'}
        </p>
        <span aria-hidden="true" className={styles.accent}>
          CHRISTMAS ROOFTOP EXPERIENCE
        </span>
      </div>
    </motion.section>
  )
}

export default PersonalizedInvitation

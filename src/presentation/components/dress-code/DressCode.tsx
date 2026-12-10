import { useInView } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { invitationAssets } from '../../../assets'
import type { SharedEventDetails } from '../../../domain/entities/event'
import AnimatedHeading from '../animated-heading/AnimatedHeading'
import FloatingParticles from '../floating-particles/FloatingParticles'
import WordReveal from '../word-reveal/WordReveal'
import TiltPhoto from './TiltPhoto'
import styles from './DressCode.module.scss'

interface DressCodeProps {
  dressCode: SharedEventDetails['dressCode']
}

function DressCode({ dressCode }: DressCodeProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const isVisible = useInView(sectionRef)
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  )

  useEffect(() => {
    const preference = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!preference) return

    function handlePreferenceChange(event: MediaQueryListEvent) {
      setReducedMotion(event.matches)
    }

    preference.addEventListener('change', handlePreferenceChange)
    return () => preference.removeEventListener('change', handlePreferenceChange)
  }, [])

  return (
    <section
      ref={sectionRef}
      aria-labelledby="dress-code-title"
      className={styles.section}
      id="dress-code"
    >
      <FloatingParticles />
      <div className={styles.content}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>Vestuario</p>
          <AnimatedHeading className={styles.title} id="dress-code-title">
            Tu mejor look navideño
          </AnimatedHeading>
          <p className={styles.dressCode}>{dressCode}</p>
          <WordReveal className={styles.note}>
            Una referencia para inspirarte; ven con tu propio estilo.
          </WordReveal>
        </div>

        <div className={styles.references}>
          <figure className={styles.reference}>
            <TiltPhoto
              alt="Referencia de outfit navideño para mujer."
              decoding="async"
              direction={1}
              height={547}
              index={0}
              isVisible={isVisible}
              loading="lazy"
              reducedMotion={reducedMotion}
              src={invitationAssets.outfitReferences.woman}
              width={365}
            />
            <figcaption>Inspiración · mujer</figcaption>
          </figure>
          <figure className={styles.reference}>
            <TiltPhoto
              alt="Referencia de outfit navideño para hombre."
              decoding="async"
              direction={-1}
              height={547}
              index={1}
              isVisible={isVisible}
              loading="lazy"
              reducedMotion={reducedMotion}
              src={invitationAssets.outfitReferences.man}
              width={365}
            />
            <figcaption>Inspiración · hombre</figcaption>
          </figure>
        </div>
      </div>
    </section>
  )
}

export default DressCode

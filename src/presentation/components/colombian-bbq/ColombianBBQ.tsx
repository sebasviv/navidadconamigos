import { invitationAssets } from '../../../assets'
import AnimatedHeading from '../animated-heading/AnimatedHeading'
import FloatingParticles from '../floating-particles/FloatingParticles'
import WordReveal from '../word-reveal/WordReveal'
import styles from './ColombianBBQ.module.scss'

function ColombianBBQ() {
  return (
    <section
      aria-labelledby="colombian-bbq-title"
      className={styles.section}
      id="barbecue"
    >
      <FloatingParticles />
      <div className={styles.content}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>Comida para compartir</p>
          <AnimatedHeading className={styles.title} id="colombian-bbq-title">
            Asado a lo colombiano
          </AnimatedHeading>
          <WordReveal className={styles.description}>
            Un asado colombiano para disfrutar entre amigos.
          </WordReveal>
        </div>
        <div className={styles.imageFrame}>
          <img
            alt="Asado colombiano."
            className={styles.image}
            decoding="async"
            height={415}
            loading="lazy"
            src={invitationAssets.barbecue}
            width={739}
          />
        </div>
      </div>
    </section>
  )
}

export default ColombianBBQ

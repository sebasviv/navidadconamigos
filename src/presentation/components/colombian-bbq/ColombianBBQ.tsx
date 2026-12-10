import { motion, useReducedMotion } from 'framer-motion'
import { invitationAssets } from '../../../assets'
import AnimatedHeading from '../animated-heading/AnimatedHeading'
import FloatingParticles from '../floating-particles/FloatingParticles'
import WordReveal from '../word-reveal/WordReveal'
import styles from './ColombianBBQ.module.scss'

function ColombianBBQ() {
  const prefersReducedMotion = useReducedMotion()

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
        <div className={styles.visual}>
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
          <motion.div
            className={styles.price}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            viewport={{ once: true, amount: 0.2 }}
            whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
          >
            <div className={styles.priceCopy}>
              <span className={styles.priceLabel}>Valor del plato</span>
              <span className={styles.priceContext}>Por persona</span>
            </div>
            <span className={styles.priceAmount}>$38.000</span>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

export default ColombianBBQ

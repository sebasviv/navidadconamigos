import { invitationAssets } from '../../../assets'
import AnimatedHeading from '../animated-heading/AnimatedHeading'
import styles from './ChristmasFood.module.scss'

interface ChristmasFoodProps {
  instruction: string
}

function ChristmasFood({ instruction }: ChristmasFoodProps) {
  return (
    <section
      aria-labelledby="christmas-food-title"
      className={styles.section}
      id="christmas-food"
    >
      <div className={styles.content}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>UNA TRADICIÓN PARA COMPARTIR</p>
          <AnimatedHeading className={styles.title} id="christmas-food-title">
            TRAE UN PEDACITO DE NAVIDAD
          </AnimatedHeading>
          <p className={styles.instruction}>{instruction}</p>
        </div>
        <img
          alt="Comida navideña para compartir."
          className={styles.image}
          decoding="async"
          height={667}
          loading="lazy"
          src={invitationAssets.christmasFood}
          width={1000}
        />
      </div>
    </section>
  )
}

export default ChristmasFood

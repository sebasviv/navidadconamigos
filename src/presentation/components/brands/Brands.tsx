import { useState } from 'react'
import { BRANDS } from '../../../data/experience-content'
import AnimatedHeading from '../animated-heading/AnimatedHeading'
import BrandMarquee from '../brand-marquee/BrandMarquee'
import FloatingParticles from '../floating-particles/FloatingParticles'
import WordReveal from '../word-reveal/WordReveal'
import styles from './Brands.module.scss'

function Brands() {
  const [showAll, setShowAll] = useState(false)

  return (
    <section aria-labelledby="brands-title" className={styles.section} id="brands">
      <FloatingParticles />
      <div className={styles.content}>
        <p className={styles.eyebrow}>Nuestros aliados</p>
        <AnimatedHeading className={styles.title} id="brands-title">
          Marcas que nos apoyan
        </AnimatedHeading>
        <WordReveal
          className={styles.subtitle}
          text="Juntos hacemos que esta experiencia sea posible."
        />
        {!showAll && <BrandMarquee items={BRANDS} />}
        <div hidden={!showAll} id="brands-grid">
          <ul className={styles.grid}>
            {BRANDS.map((brand) => {
              const logo = (
                <img
                  alt={`Logotipo de ${brand.name}`}
                  decoding="async"
                  loading="lazy"
                  src={brand.logo}
                  style={
                    brand.logoCropAspectRatio
                      ? { aspectRatio: brand.logoCropAspectRatio, objectFit: 'cover' }
                      : undefined
                  }
                />
              )
              const logoClassName = [
                styles.logo,
                brand.lightBackground && styles.lightBackground,
              ]
                .filter(Boolean)
                .join(' ')

              return (
                <li className={styles.gridItem} key={brand.name}>
                  {brand.url ? (
                    <a
                      className={logoClassName}
                      href={brand.url}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      {logo}
                    </a>
                  ) : (
                    <span className={logoClassName}>{logo}</span>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
        <div className={styles.actions}>
          <button
            aria-controls="brands-grid"
            aria-expanded={showAll}
            className={styles.toggle}
            onClick={() => setShowAll((previous) => !previous)}
            type="button"
          >
            {showAll ? 'Ver menos' : 'Ver todas'}
          </button>
          <p className={styles.tagline}>GOOD BRANDS · GOOD VIBES</p>
        </div>
      </div>
    </section>
  )
}

export default Brands

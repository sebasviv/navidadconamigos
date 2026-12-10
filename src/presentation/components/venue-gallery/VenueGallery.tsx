import { useEffect, useRef, useState } from 'react'
import { invitationAssets } from '../../../assets'
import { ROOFTOP_PHOTOS } from '../../../data/experience-content'
import AnimatedHeading from '../animated-heading/AnimatedHeading'
import FloatingParticles from '../floating-particles/FloatingParticles'
import WordReveal from '../word-reveal/WordReveal'
import styles from './VenueGallery.module.scss'

function VenueGallery() {
  const [selectedPhoto, setSelectedPhoto] = useState<
    (typeof ROOFTOP_PHOTOS)[number] | null
  >(null)
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  )
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const preference = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!preference) return

    function handlePreferenceChange(event: MediaQueryListEvent) {
      setReducedMotion(event.matches)
      if (event.matches) videoRef.current?.pause()
    }

    preference.addEventListener('change', handlePreferenceChange)
    return () => preference.removeEventListener('change', handlePreferenceChange)
  }, [])

  return (
    <section
      aria-labelledby="venue-gallery-title"
      className={styles.section}
      id="venue"
    >
      <FloatingParticles />
      <div className={styles.content}>
        <p className={styles.eyebrow}>La terraza</p>
        <AnimatedHeading className={styles.title} id="venue-gallery-title">
          Nos vemos en el rooftop
        </AnimatedHeading>
        <WordReveal className={styles.intro}>
          Conoce el espacio donde celebraremos juntos.
        </WordReveal>
        <div className={styles.viewer}>
          {selectedPhoto === null ? (
            <video
              ref={videoRef}
              aria-label="Video del rooftop"
              autoPlay={!reducedMotion}
              controls
              muted
              playsInline
              poster={ROOFTOP_PHOTOS[0].src}
              preload="metadata"
              src={invitationAssets.rooftop.video}
            >
              Tu navegador no permite reproducir este video.
            </video>
          ) : (
            <img alt={selectedPhoto.alt} src={selectedPhoto.src} />
          )}
        </div>
        <div aria-label="Contenido del rooftop" className={styles.photos} role="group">
          <button
            aria-label="Ver video del rooftop"
            aria-pressed={selectedPhoto === null}
            className={styles.thumbnail}
            onClick={() => setSelectedPhoto(null)}
            type="button"
          >
            <img alt="" src={ROOFTOP_PHOTOS[0].src} />
            <span>Video</span>
          </button>
          {ROOFTOP_PHOTOS.map((photo) => (
            <button
              key={photo.src}
              aria-label={`Ver foto: ${photo.alt}`}
              aria-pressed={selectedPhoto === photo}
              className={styles.thumbnail}
              onClick={() => setSelectedPhoto(photo)}
              type="button"
            >
              <img alt="" decoding="async" loading="lazy" src={photo.src} />
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

export default VenueGallery

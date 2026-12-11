import { motion, useInView, useReducedMotion } from 'framer-motion'
import { useRef } from 'react'
import type { EventVariant, SharedEventDetails } from '../../../domain/entities/event'
import { getEventDurationHours } from '../../../domain/usecases/get-event-duration-hours'
import AnimatedHeading from '../animated-heading/AnimatedHeading'
import ColombianBBQ from '../colombian-bbq/ColombianBBQ'
import DressCode from '../dress-code/DressCode'
import FloatingParticles from '../floating-particles/FloatingParticles'
import MusicExperience from '../music-experience/MusicExperience'
import VenueGallery from '../venue-gallery/VenueGallery'
import WordReveal from '../word-reveal/WordReveal'
import styles from './EventPlan.module.scss'

interface EventPlanProps {
  event: EventVariant
  shared: SharedEventDetails
}

function EventPlan({ event, shared }: EventPlanProps) {
  const sharingCalloutRef = useRef<HTMLElement>(null)
  const sharingCalloutInView = useInView(sharingCalloutRef, {
    once: true,
    amount: 0.2,
  })
  const reducedMotion = useReducedMotion()
  const durationHours = getEventDurationHours(shared.schedule)
  const durationLabel = new Intl.NumberFormat('es-CO', {
    maximumFractionDigits: 1,
  }).format(durationHours)

  return (
    <section aria-labelledby="event-plan-title" className={styles.section} id="plan">
      <div className={styles.content}>
        <FloatingParticles />
        <p className={styles.eyebrow}>El plan</p>
        <AnimatedHeading className={styles.title} id="event-plan-title">
          Una fiesta para recordar
        </AnimatedHeading>
        <WordReveal className={styles.description} text={event.description} />
        <ul className={styles.highlights}>
          <li>
            <strong>{durationLabel}</strong>
            <span>horas de celebración</span>
          </li>
          <li>
            <strong>Más de 10 DJs en vivo</strong>
            <span>De clubs reconocidos en la ciudad.</span>
          </li>
          <li>
            <strong>Experiencias</strong>
            <span>Contaremos con marcas de cocktails, gastronomía y más...</span>
          </li>
        </ul>
        {event.additionalInstruction !== undefined && (
          <motion.aside
            className={styles.sharingCallout}
            ref={sharingCalloutRef}
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={
              reducedMotion || sharingCalloutInView
                ? { opacity: 1, y: 0 }
                : { opacity: 0, y: 12 }
            }
            transition={{ duration: reducedMotion ? 0 : 0.8, ease: 'easeOut' }}
            aria-labelledby="sharing-callout-title"
          >
            <div className={styles.sharingHeader}>
              <motion.span
                className={styles.giftIcon}
                initial={reducedMotion ? false : { opacity: 0, scale: 0.85 }}
                animate={
                  reducedMotion || sharingCalloutInView
                    ? { opacity: 1, scale: 1 }
                    : { opacity: 0, scale: 0.85 }
                }
                transition={{ duration: reducedMotion ? 0 : 0.5, ease: 'easeOut' }}
                aria-hidden="true"
              >
                <svg fill="none" viewBox="0 0 24 24">
                  <path
                    d="M20 12v9H4v-9M2 7h20v5H2zM12 7v14M12 7H7.5a2.5 2.5 0 1 1 2.3-3.5L12 7Zm0 0h4.5a2.5 2.5 0 1 0-2.3-3.5L12 7Z"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.5"
                  />
                </svg>
              </motion.span>
              <h3 className={styles.sharingTitle} id="sharing-callout-title">
                ¡Trae algo para compartir!
              </h3>
            </div>
            <p className={styles.sharingDescription}>{event.additionalInstruction}</p>
            <ul className={styles.sharingTags} aria-label="Ideas para compartir">
              {['Buñuelos', 'Natilla', 'Vino', 'Galletas'].map((tag, index) => (
                <motion.li
                  key={tag}
                  initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={
                    reducedMotion || sharingCalloutInView
                      ? { opacity: 1, y: 0 }
                      : { opacity: 0, y: 6 }
                  }
                  transition={{
                    duration: reducedMotion ? 0 : 0.4,
                    delay: reducedMotion ? 0 : index * 0.1,
                    ease: 'easeOut',
                  }}
                >
                  {tag}
                </motion.li>
              ))}
            </ul>
          </motion.aside>
        )}
      </div>
      <VenueGallery />
      <MusicExperience
        eventSchedule={shared.schedule}
        genres={shared.musicGenres}
        schedule={shared.musicSchedule}
      />
      <ColombianBBQ />
      <DressCode dressCode={shared.dressCode} />
    </section>
  )
}

export default EventPlan

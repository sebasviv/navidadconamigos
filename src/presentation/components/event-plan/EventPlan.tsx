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
            <strong>Más de 5 DJs en vivo</strong>
            <span>De clubs reconocidos en la ciudad.</span>
          </li>
          <li>
            <strong>Experiencias</strong>
            <span>Contaremos con marcas de cocktails, gastronomía y más...</span>
          </li>
        </ul>
        {event.additionalInstruction !== undefined && (
          <p className={styles.instruction}>{event.additionalInstruction}</p>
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

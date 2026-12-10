import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import type { EventSchedule } from '../../../../domain/entities/event'
import type { MusicSchedule } from '../../../../domain/entities/music-schedule'
import AnimatedHeading from '../../animated-heading/AnimatedHeading'
import WordReveal from '../../word-reveal/WordReveal'
import CurrentDjCard from './CurrentDjCard'
import UpcomingDjCard from './UpcomingDjCard'
import { useLiveSchedule } from './useLiveSchedule'
import styles from './live-now.module.scss'

interface LiveNowProps {
  eventSchedule: EventSchedule
  getNow?: () => number
  schedule: MusicSchedule
}

const timeFormatter = new Intl.DateTimeFormat('es-CO', {
  hour: '2-digit',
  hourCycle: 'h23',
  minute: '2-digit',
  timeZone: 'America/Bogota',
})

const dateFormatter = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'long',
  timeZone: 'America/Bogota',
  weekday: 'long',
  year: 'numeric',
})

function formatDuration(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  if (hours > 0) return `${hours} h ${minutes.toString().padStart(2, '0')} min`
  if (minutes > 0) return `${minutes} min ${seconds.toString().padStart(2, '0')} s`
  return `${seconds} s`
}

function RadioIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="2" fill="currentColor" />
      <path
        d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.5 5.5a9.2 9.2 0 0 0 0 13M18.5 5.5a9.2 9.2 0 0 1 0 13"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.7"
      />
    </svg>
  )
}

function LiveNow({ eventSchedule, getNow, schedule }: LiveNowProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const [isInView, setIsInView] = useState(false)
  const prefersReducedMotion = useReducedMotion() ?? false
  const liveSchedule = useLiveSchedule(eventSchedule, schedule, { getNow })
  const { currentSet, eventStatus, nextSet } = liveSchedule

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry?.isIntersecting ?? false)
      },
      { threshold: 0.01 },
    )

    observer.observe(section)
    return () => observer.disconnect()
  }, [])

  const stateKey =
    eventStatus === 'not-started'
      ? 'coming-soon'
      : eventStatus === 'finished'
        ? 'finished'
        : (currentSet?.id ?? 'break')

  return (
    <section
      aria-labelledby="live-now-title"
      className={styles.section}
      data-in-viewport={isInView ? 'true' : 'false'}
      id="live-now"
      ref={sectionRef}
    >
      <div className={styles.header}>
        <p className={styles.eyebrow}>FESTIVAL LIVE STATUS</p>
        <div className={styles.titleLine}>
          <AnimatedHeading className={styles.title} id="live-now-title">
            Live Now
          </AnimatedHeading>
          <span className={styles.radioIcon}>
            <RadioIcon />
          </span>
        </div>
        <div className={styles.headerDetails}>
          <WordReveal className={styles.subtitle} text="Sigue el ritmo de la fiesta." />
          <p className={styles.colombiaTime}>
            Hora en Colombia
            <time dateTime={new Date(liveSchedule.now).toISOString()}>
              {timeFormatter.format(new Date(liveSchedule.now))}
            </time>
          </p>
        </div>
      </div>

      <div className={styles.statusArea}>
        <AnimatePresence initial={false} mode="wait">
          {eventStatus === 'not-started' && (
            <motion.article
              animate={{ opacity: 1, y: 0 }}
              className={styles.statusCard}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              key={stateKey}
              transition={{ duration: prefersReducedMotion ? 0 : 0.4 }}
            >
              <span className={styles.statusLabel}>COMING SOON</span>
              <h3>¡La fiesta aún no ha comenzado!</h3>
              <p>
                Vuelve durante el evento para conocer quién está en la cabina y quién
                será el siguiente artista.
              </p>
              <dl className={styles.eventTiming}>
                <div>
                  <dt>Fecha del evento</dt>
                  <dd>{dateFormatter.format(new Date(eventSchedule.startsAt))}</dd>
                </div>
                <div>
                  <dt>Inicio oficial</dt>
                  <dd>{timeFormatter.format(new Date(eventSchedule.startsAt))}</dd>
                </div>
              </dl>
              {nextSet && (
                <div className={styles.firstSet}>
                  <span>Próximo set programado</span>
                  <strong>{nextSet.artistName}</strong>
                </div>
              )}
            </motion.article>
          )}

          {eventStatus === 'live' && currentSet && (
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className={styles.liveComposition}
              exit={
                prefersReducedMotion
                  ? undefined
                  : { opacity: 0, y: -8, transition: { duration: 0.2 } }
              }
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              key={stateKey}
              transition={{ duration: prefersReducedMotion ? 0 : 0.4 }}
            >
              <CurrentDjCard
                isInView={isInView}
                progress={liveSchedule.progress}
                remainingLabel={formatDuration(liveSchedule.remainingSetTimeMs)}
                set={currentSet}
                timeFormatter={timeFormatter}
              />
              <UpcomingDjCard
                isClosingSet={currentSet.isClosingSet}
                nextSet={nextSet}
                timeFormatter={timeFormatter}
                timeUntilNext={
                  nextSet
                    ? formatDuration(Date.parse(nextSet.startAt) - liveSchedule.now)
                    : undefined
                }
              />
            </motion.div>
          )}

          {eventStatus === 'live' && !currentSet && (
            <motion.article
              animate={{ opacity: 1, y: 0 }}
              className={styles.statusCard}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              key={stateKey}
              transition={{ duration: prefersReducedMotion ? 0 : 0.4 }}
            >
              <span className={styles.statusLabel}>ON A BREAK</span>
              <h3>La fiesta continúa</h3>
              <p>En este momento no hay un DJ programado.</p>
              {nextSet ? (
                <UpcomingDjCard
                  isClosingSet={false}
                  nextSet={nextSet}
                  timeFormatter={timeFormatter}
                  timeUntilNext={formatDuration(
                    Date.parse(nextSet.startAt) - liveSchedule.now,
                  )}
                />
              ) : (
                <p className={styles.endMessage}>
                  Hemos llegado al final de la programación musical.
                </p>
              )}
            </motion.article>
          )}

          {eventStatus === 'finished' && (
            <motion.article
              animate={{ opacity: 1, y: 0 }}
              className={styles.statusCard}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              key={stateKey}
              transition={{ duration: prefersReducedMotion ? 0 : 0.4 }}
            >
              <span className={styles.statusLabel}>THAT&apos;S A WRAP!</span>
              <h3>¡Gracias por bailar con nosotros!</h3>
              <p>Una Navidad, grandes momentos y una pista llena de recuerdos.</p>
            </motion.article>
          )}
        </AnimatePresence>
      </div>

      <p className={styles.disclaimer}>
        Información basada en la programación del evento. Los horarios pueden estar
        sujetos a cambios.
      </p>
    </section>
  )
}

export default LiveNow

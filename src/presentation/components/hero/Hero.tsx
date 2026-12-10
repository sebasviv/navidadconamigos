import { useEffect, useMemo, useState } from 'react'
import type { MouseEvent } from 'react'
import { motion, stagger, useReducedMotion } from 'framer-motion'
import { invitationAssets } from '../../../assets'
import { formatEventSchedule } from '../../../core/format-event-schedule'
import type { EventVariant, SharedEventDetails } from '../../../domain/entities/event'
import { calculateCountdown } from '../../../domain/usecases/calculate-countdown'
import { getCurrentDjSet } from '../../../domain/usecases/live-schedule'
import EditorialMaskReveal from '../editorial-mask-reveal/EditorialMaskReveal'
import FloatingParticles from '../floating-particles/FloatingParticles'
import { revealMusicExperience } from '../music-experience/music-experience-events'
import CinematicImage from './CinematicImage'
import styles from './Hero.module.scss'

interface HeroProps {
  event: EventVariant | null
  guestName: string | null
  shared: SharedEventDetails
}

const COUNTDOWN_UNITS = [
  { key: 'days', label: 'días' },
  { key: 'hours', label: 'horas' },
  { key: 'minutes', label: 'min' },
  { key: 'seconds', label: 'seg' },
] as const

const EDITORIAL_EASING = [0.22, 1, 0.36, 1] as const

const heroContentVariants = {
  hidden: {},
  visible: {},
}

const fadeVariants = (delay: number) => ({
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      duration: 0.55,
      delay,
      ease: EDITORIAL_EASING,
    },
  },
})

function Hero({ event, shared }: HeroProps) {
  const [now, setNow] = useState(() => Date.now())
  const [particlesEnabled, setParticlesEnabled] = useState(false)
  const prefersReducedMotion = useReducedMotion()
  const scheduleLabels = useMemo(
    () => formatEventSchedule(shared.schedule),
    [shared.schedule],
  )
  const countdown = calculateCountdown(
    shared.schedule.startsAt,
    shared.schedule.endsAt,
    now,
  )
  const currentDjSet =
    countdown.status === 'during' ? getCurrentDjSet(shared.musicSchedule, now) : null
  const eventVariant =
    event?.id === 'anderson-30'
      ? 'birthday'
      : event?.id === 'christmas-novena'
        ? 'novena'
        : 'generic'
  const title = event?.title ?? 'Christmas Rooftop Experience 2026'
  const subtitle =
    event?.subtitle ?? 'Una celebración especial de Navidad entre amigos.'
  const initialMotion = prefersReducedMotion ? false : { opacity: 0, y: 20 }
  const motionTransition = { duration: prefersReducedMotion ? 0 : 0.55 }
  const titleDelay = stagger(0.18, { startDelay: 0.2 })

  function handleLiveNavigation(
    event: MouseEvent<HTMLAnchorElement>,
    targetId: 'lineup' | 'live-now',
  ) {
    event.preventDefault()
    revealMusicExperience()

    window.requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      })
    })
  }

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNow(Date.now())
    }, 1000)

    return () => window.clearInterval(intervalId)
  }, [])

  return (
    <section
      aria-labelledby="hero-title"
      className={styles.hero}
      data-variant={eventVariant}
      id="hero"
    >
      <FloatingParticles enabled={particlesEnabled} />
      <div className={styles.layout}>
        <motion.div
          animate="visible"
          className={styles.copy}
          initial={prefersReducedMotion ? false : 'hidden'}
          variants={heroContentVariants}
        >
          <motion.p className={styles.eyebrow} variants={fadeVariants(0)}>
            {event?.eyebrow ?? 'Christmas Rooftop Experience 2026'}
          </motion.p>
          {/* {guestName && (
            <p className={styles.invitationLabel}>Invitación especial para:</p>
          )}
          <p className={styles.greeting}>
            {guestName ? `${guestName}` : 'TE ESPERAMOS'}
          </p> */}
          <motion.div
            className={styles.titleDivider}
            aria-hidden="true"
            variants={fadeVariants(0.1)}
          />
          <h1
            aria-label={event !== null ? title : undefined}
            className={styles.title}
            id="hero-title"
          >
            {eventVariant !== 'generic' ? (
              <span
                aria-hidden="true"
                className={styles.titleLines}
                data-editorial-title
              >
                {event?.titleLines.map((line, index) => (
                  <EditorialMaskReveal
                    className={
                      index === (event.titleLines.length ?? 0) - 1
                        ? `${styles.titleLine} ${styles.titleAccent}`
                        : styles.titleLine
                    }
                    dataLine={index + 1}
                    delay={
                      titleDelay(index, event.titleLines.length) +
                      (index === event.titleLines.length - 1 ? 0.09 : 0)
                    }
                    duration={index === (event.titleLines.length ?? 0) - 1 ? 1 : 0.85}
                    easing={EDITORIAL_EASING}
                    key={line}
                    offsetY="110%"
                    once
                    trigger
                  >
                    {line}
                  </EditorialMaskReveal>
                ))}
              </span>
            ) : (
              title
            )}
          </h1>
          <motion.p
            className={styles.subtitle}
            onAnimationComplete={() => setParticlesEnabled(true)}
            variants={fadeVariants(
              eventVariant === 'novena' ? 0.9 : eventVariant === 'birthday' ? 1.1 : 0.2,
            )}
          >
            {subtitle}
          </motion.p>

          <dl className={styles.eventDetails}>
            <div className={styles.detail}>
              <dt>Fecha</dt>
              <dd>{scheduleLabels.startDate}</dd>
            </div>
            <div className={styles.detail}>
              <dt>Horario</dt>
              <dd>
                {scheduleLabels.startTime}
                <span aria-hidden="true"> — </span>
                {scheduleLabels.endTime}
              </dd>
            </div>
            <div className={styles.detail}>
              <dt>Dirección</dt>
              <dd>
                {shared.address}
                <a
                  className={styles.locationLink}
                  href="https://maps.app.goo.gl/V1CddHZeH9WDysRa6?g_st=iw"
                  rel="noreferrer"
                  target="_blank"
                >
                  Ver ubicacion en google maps
                </a>
              </dd>
            </div>
          </dl>

          <a className={styles.primaryAction} href="#confirmation">
            <svg
              aria-hidden="true"
              className={styles.actionIcon}
              fill="none"
              viewBox="0 0 24 24"
            >
              <path
                d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM8 12l3 3 5-6"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
              />
            </svg>
            Confirmar asistencia
          </a>
          {event !== null && (
            <a
              className={styles.liveAction}
              data-live={currentDjSet ? 'true' : 'false'}
              href={countdown.status === 'after' ? '#lineup' : '#live-now'}
              onClick={(clickEvent) =>
                handleLiveNavigation(
                  clickEvent,
                  countdown.status === 'after' ? 'lineup' : 'live-now',
                )
              }
            >
              <svg
                aria-hidden="true"
                className={styles.actionIcon}
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle cx="12" cy="12" r="2" fill="currentColor" />
                <path
                  d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.5 5.5a9.2 9.2 0 0 0 0 13M18.5 5.5a9.2 9.2 0 0 1 0 13"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="1.7"
                />
              </svg>
              <span>
                {countdown.status === 'after'
                  ? 'Revive el line-up'
                  : 'Sigue el evento en vivo'}
              </span>
              {currentDjSet && <span className={styles.liveBadge}>LIVE</span>}
            </a>
          )}

          <div className={styles.countdown}>
            {countdown.status === 'before' ? (
              <>
                <p className={styles.countdownLabel}>La fiesta comienza en</p>
                <div
                  aria-label="Cuenta regresiva hasta el inicio del evento"
                  className={styles.countdownValues}
                  role="timer"
                >
                  {COUNTDOWN_UNITS.map(({ key, label }) => (
                    <div className={styles.countdownUnit} key={key}>
                      <span className={styles.countdownNumber}>
                        {countdown.remaining[key].toString().padStart(2, '0')}
                      </span>
                      <span className={styles.countdownUnitLabel}>{label}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className={styles.countdownMessage}>
                {countdown.status === 'during'
                  ? '¡La fiesta ya empezó!'
                  : 'Gracias por celebrar con nosotros.'}
              </p>
            )}
          </div>
        </motion.div>

        <div className={styles.visual}>
          {eventVariant === 'birthday' ? (
            <>
              <span aria-hidden="true" className={styles.ageMark}>
                30
              </span>
              <motion.div
                className={styles.portraitFrame}
                initial={initialMotion}
                transition={{ ...motionTransition, delay: 0.12 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <img
                  alt="Retrato de Anderson para su celebración de 30 años."
                  decoding="async"
                  fetchPriority="high"
                  height={720}
                  src={invitationAssets.andersonPortrait}
                  width={1280}
                />
              </motion.div>
            </>
          ) : eventVariant === 'novena' ? (
            <CinematicImage
              alt="Novena bailable."
              src={invitationAssets.novenaBailable}
            />
          ) : (
            <motion.div
              className={styles.rooftopFrame}
              initial={initialMotion}
              transition={{ ...motionTransition, delay: 0.12 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <img
                alt="Terraza con jardineras y vista de la ciudad."
                decoding="async"
                fetchPriority="high"
                src={invitationAssets.rooftop.photos[0]}
              />
              <span aria-hidden="true" className={styles.discoOrb} />
            </motion.div>
          )}
        </div>
      </div>
    </section>
  )
}

export default Hero

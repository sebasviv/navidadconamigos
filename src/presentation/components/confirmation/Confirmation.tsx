import { QRCodeSVG } from 'qrcode.react'
import { motion, useReducedMotion } from 'framer-motion'
import type { EventVariant, SharedEventDetails } from '../../../domain/entities/event'
import { buildGoogleCalendarUrl } from '../../../domain/usecases/build-google-calendar-url'
import AnimatedHeading from '../animated-heading/AnimatedHeading'
import FloatingParticles from '../floating-particles/FloatingParticles'
import WordReveal from '../word-reveal/WordReveal'
import styles from './Confirmation.module.scss'
import RsvpForm from './RsvpForm'

interface ConfirmationProps {
  event: EventVariant | null
  shared: SharedEventDetails
  invitedName: string | null
}

function Confirmation({ event, shared, invitedName }: ConfirmationProps) {
  const prefersReducedMotion = useReducedMotion()
  const { invitation, additionalGuest, note } = shared.entry
  const cards = [
    invitation,
    {
      ...additionalGuest,
      value: new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: additionalGuest.currency,
        maximumFractionDigits: 0,
      })
        .format(additionalGuest.amount)
        .replace(/\s/gu, ''),
    },
  ]

  return (
    <section
      aria-labelledby="confirmation-title"
      className={styles.section}
      id="confirmation"
    >
      <FloatingParticles />
      <div className={styles.content}>
        <p className={styles.eyebrow}>Información de acceso</p>
        <AnimatedHeading className={styles.title} id="confirmation-title">
          Celebremos juntos
        </AnimatedHeading>
        <div className={styles.conditions}>
          <ul className={styles.cards}>
            {cards.map((card, index) => (
              <motion.li
                className={styles.card}
                initial={
                  prefersReducedMotion ? false : { opacity: 0, scale: 0.92, y: 15 }
                }
                key={card.label}
                transition={{
                  duration: 0.6,
                  delay: index * 0.15,
                  ease: [0.22, 1, 0.36, 1],
                }}
                viewport={{ once: true, amount: 0.2 }}
                whileInView={
                  prefersReducedMotion ? undefined : { opacity: 1, scale: 1, y: 0 }
                }
              >
                <span className={styles.cardLabel}>{card.label}</span>
                <strong className={styles.cardValue}>{card.value}</strong>
                <span className={styles.cardDetail}>{card.detail}</span>
              </motion.li>
            ))}
          </ul>
          <WordReveal className={styles.note} text={note} />
        </div>
        {event !== null && (
          <>
            <RsvpForm
              eventId={event.queryValue}
              invitedName={invitedName}
              key={`${event.queryValue}:${invitedName ?? ''}`}
            />
            <div className={styles.actions}>
              <div className={styles.actionCopy}>
                <AnimatedHeading level={3}>Únete al grupo</AnimatedHeading>
                <p>Abre el grupo de WhatsApp para conocer los detalles de la fiesta.</p>
                <a
                  aria-label="Abrir grupo de WhatsApp"
                  className={styles.whatsapp}
                  href={event.whatsappUrl}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
                    <path
                      d="M5.2 18.2 4 21l3.2-1.1A9 9 0 1 0 5.2 18.2Z"
                      stroke="currentColor"
                      strokeLinejoin="round"
                      strokeWidth="1.7"
                    />
                    <path
                      d="M8.6 8.1c.3-.3.7-.4 1-.1l1 1.4c.2.3.2.6-.1.9l-.6.7a7.1 7.1 0 0 0 3.1 3.1l.7-.6c.3-.3.6-.3.9-.1l1.4 1c.3.3.2.7-.1 1-.6.7-1.4 1-2.2.7a9.3 9.3 0 0 1-5.8-5.8c-.3-.8 0-1.6.7-2.2Z"
                      fill="currentColor"
                    />
                  </svg>
                  Unirse al grupo de WhatsApp
                </a>
                <p>Unirte al grupo no registra ni confirma tu asistencia.</p>
                <a
                  className={styles.calendar}
                  href={buildGoogleCalendarUrl(event, shared)}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
                    <rect
                      x="3"
                      y="5"
                      width="18"
                      height="16"
                      rx="2"
                      stroke="currentColor"
                      strokeWidth="1.7"
                    />
                    <path
                      d="M7 3v4m10-4v4M3 10h18"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeWidth="1.7"
                    />
                  </svg>
                  Agregar a Google Calendar
                </a>
              </div>
              <div className={styles.qr}>
                <QRCodeSVG
                  aria-hidden="true"
                  bgColor="#ffffff"
                  fgColor="#000000"
                  marginSize={4}
                  size={200}
                  value={event.whatsappUrl}
                />
                <p>Escanea para abrir el grupo en tu teléfono.</p>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  )
}

export default Confirmation

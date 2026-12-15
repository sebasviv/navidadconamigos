import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { DEVELOPER_CREDIT } from '../../../data/experience-content'
import type { VerifiedGuest } from '../../../domain/entities/rsvp'
import styles from './GuestVerification.module.scss'
import {
  useGuestVerification,
  type GuestVerificationStatus,
} from './use-guest-verification'

const READER_ELEMENT_ID = 'guest-verification-reader'

function ResultIcon({
  status,
  reducedMotion,
}: {
  readonly status: GuestVerificationStatus
  readonly reducedMotion: boolean
}) {
  const warning = status === 'ALREADY_CHECKED_IN' || status === 'VERIFICATION_DISABLED'
  const error =
    status === 'INVALID' || status === 'NETWORK_ERROR' || status === 'CAMERA_ERROR'

  return (
    <motion.svg
      animate={{ opacity: 1, scale: 1 }}
      aria-hidden="true"
      className={styles.resultIcon}
      initial={reducedMotion ? false : { opacity: 0, scale: 0.7 }}
      transition={{ duration: reducedMotion ? 0 : 0.3 }}
      viewBox="0 0 64 64"
    >
      <circle cx="32" cy="32" r="28" />
      {warning ? (
        <>
          <path d="M32 17v19" />
          <circle cx="32" cy="45" r="1.5" fill="currentColor" stroke="none" />
        </>
      ) : error ? (
        <path d="m22 22 20 20m0-20L22 42" />
      ) : (
        <path d="m19 32 9 9 18-19" />
      )}
    </motion.svg>
  )
}

function formatCheckInTime(value: string): string {
  if (value === '') return ''

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  return new Intl.DateTimeFormat('es-CO', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'America/Bogota',
  }).format(date)
}

function GuestSummary({
  guest,
  checkedInAt,
}: {
  readonly guest: VerifiedGuest
  readonly checkedInAt: string
}) {
  const formattedTime = formatCheckInTime(checkedInAt)

  return (
    <div className={styles.guest}>
      <p className={styles.guestName}>
        {guest.firstName} {guest.lastName}
      </p>
      <p className={styles.guestDetail}>{guest.eventName}</p>
      {guest.id !== undefined && (
        <p className={styles.guestDetail}>
          Registro #{String(guest.id).padStart(4, '0')}
        </p>
      )}
      {formattedTime !== '' && (
        <p className={styles.guestDetail}>Ingreso: {formattedTime}</p>
      )}
    </div>
  )
}

function GuestVerification() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const verification = useGuestVerification(READER_ELEMENT_ID)
  const prefersReducedMotion = useReducedMotion()
  const analyzingImage =
    verification.status === 'PROCESSING' &&
    verification.message === 'Analizando imagen...'
  const scanVisible =
    verification.status === 'IDLE' ||
    verification.status === 'SCANNING' ||
    analyzingImage

  useEffect(() => {
    const previousTitle = document.title
    const previousRobots =
      document.querySelector<HTMLMetaElement>('meta[name="robots"]')
    const robots = previousRobots ?? document.createElement('meta')
    const previousContent = previousRobots?.content ?? null

    if (previousRobots === null) {
      robots.name = 'robots'
      document.head.append(robots)
    }
    robots.content = 'noindex, nofollow'
    document.title = 'Guest Verification · Christmas Rooftop Experience 2026'

    return () => {
      document.title = previousTitle
      if (previousRobots === null) {
        robots.remove()
      } else if (previousContent !== null) {
        robots.content = previousContent
      }
    }
  }, [])

  const openFilePicker = () => fileInputRef.current?.click()

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <p className={styles.eyebrow}>Christmas Rooftop Experience 2026</p>
          <h1 className={styles.title}>Guest Verification</h1>
          <p className={styles.subtitle}>
            Escanea el código QR del invitado para verificar su acceso.
          </p>
        </header>

        <section aria-label="Verificación de entrada" className={styles.panel}>
          <div className={styles.scannerStage} hidden={!scanVisible}>
            <div
              aria-label="Vista del escáner"
              className={styles.reader}
              id={READER_ELEMENT_ID}
            />
            {verification.status === 'IDLE' && (
              <div className={styles.cameraPlaceholder}>
                <svg aria-hidden="true" viewBox="0 0 48 48">
                  <path d="M8 14h8l3-5h10l3 5h8a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V18a4 4 0 0 1 4-4Z" />
                  <circle cx="24" cy="28" r="9" />
                </svg>
                <p>
                  Activa la cámara o carga una imagen con el código QR. Las imágenes se
                  procesan únicamente en este dispositivo.
                </p>
              </div>
            )}
            {verification.status === 'SCANNING' && (
              <>
                <div aria-hidden="true" className={styles.scanFrame} />
                <div className={styles.scanStatus} role="status">
                  <span aria-hidden="true" className={styles.statusDot} />
                  {verification.message}
                </div>
              </>
            )}
          </div>

          <AnimatePresence mode="wait">
            {verification.status === 'PROCESSING' && (
              <motion.div
                animate={{ opacity: 1 }}
                className={styles.processing}
                exit={{ opacity: 0 }}
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                key="processing"
                role="status"
              >
                <span aria-hidden="true" className={styles.spinner} />
                <p>{verification.message}</p>
              </motion.div>
            )}

            {verification.status === 'VALID' && verification.guest && (
              <motion.div
                animate={{ opacity: 1 }}
                className={styles.result}
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                key="valid"
                role="status"
              >
                <ResultIcon
                  reducedMotion={prefersReducedMotion === true}
                  status={verification.status}
                />
                <h2 className={styles.resultTitle}>Acceso válido</h2>
                <GuestSummary guest={verification.guest} checkedInAt="" />
                <div className={styles.resultActions}>
                  <button
                    className={styles.button}
                    onClick={() => void verification.confirmCheckIn()}
                    type="button"
                  >
                    Confirmar ingreso
                  </button>
                  <button
                    className={`${styles.button} ${styles.buttonSecondary}`}
                    onClick={() => void verification.reset()}
                    type="button"
                  >
                    Cancelar
                  </button>
                </div>
              </motion.div>
            )}

            {verification.status === 'CHECK_IN_SUCCESS' && verification.guest && (
              <motion.div
                animate={{ opacity: 1 }}
                className={styles.result}
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                key="success"
                role="status"
              >
                <ResultIcon
                  reducedMotion={prefersReducedMotion === true}
                  status={verification.status}
                />
                <h2 className={styles.resultTitle}>Ingreso registrado</h2>
                <p className={styles.resultMessage}>{verification.message}</p>
                <GuestSummary
                  guest={verification.guest}
                  checkedInAt={verification.checkedInAt}
                />
                <div className={styles.resultActions}>
                  <button
                    className={styles.button}
                    onClick={() => void verification.reset()}
                    type="button"
                  >
                    Escanear siguiente invitado
                  </button>
                </div>
              </motion.div>
            )}

            {verification.status === 'ALREADY_CHECKED_IN' && verification.guest && (
              <motion.div
                animate={{ opacity: 1 }}
                className={styles.result}
                data-tone="warning"
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                key="used"
                role="status"
              >
                <ResultIcon
                  reducedMotion={prefersReducedMotion === true}
                  status={verification.status}
                />
                <h2 className={styles.resultTitle}>Entrada ya utilizada</h2>
                <p className={styles.resultMessage}>{verification.message}</p>
                <GuestSummary
                  guest={verification.guest}
                  checkedInAt={verification.checkedInAt}
                />
                <div className={styles.resultActions}>
                  <button
                    className={styles.button}
                    onClick={() => void verification.reset()}
                    type="button"
                  >
                    Escanear otra entrada
                  </button>
                </div>
              </motion.div>
            )}

            {(verification.status === 'INVALID' ||
              verification.status === 'VERIFICATION_DISABLED' ||
              verification.status === 'NETWORK_ERROR' ||
              verification.status === 'CAMERA_ERROR') && (
              <motion.div
                animate={{ opacity: 1 }}
                className={styles.result}
                data-tone={
                  verification.status === 'VERIFICATION_DISABLED' ? 'warning' : 'error'
                }
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                key={verification.status}
                role={verification.status === 'NETWORK_ERROR' ? 'alert' : 'status'}
              >
                <ResultIcon
                  reducedMotion={prefersReducedMotion === true}
                  status={verification.status}
                />
                <h2 className={styles.resultTitle}>
                  {verification.status === 'VERIFICATION_DISABLED'
                    ? 'Verificación no disponible'
                    : verification.status === 'CAMERA_ERROR'
                      ? 'Problema con la cámara'
                      : verification.status === 'NETWORK_ERROR'
                        ? 'Error de conexión'
                        : 'Entrada no válida'}
                </h2>
                <p className={styles.resultMessage}>{verification.message}</p>
                <div className={styles.resultActions}>
                  {verification.status === 'NETWORK_ERROR' ? (
                    <button
                      className={styles.button}
                      onClick={() => void verification.retry()}
                      type="button"
                    >
                      Reintentar
                    </button>
                  ) : (
                    <button
                      className={styles.button}
                      onClick={() => void verification.reset()}
                      type="button"
                    >
                      Volver a escanear
                    </button>
                  )}
                  {(verification.status === 'NETWORK_ERROR' ||
                    verification.status === 'CAMERA_ERROR') && (
                    <button
                      className={`${styles.button} ${styles.buttonSecondary}`}
                      onClick={openFilePicker}
                      type="button"
                    >
                      Cargar una imagen
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {scanVisible && (
            <div className={styles.controls}>
              <button
                className={styles.button}
                disabled={verification.status === 'SCANNING'}
                onClick={() => void verification.startCamera()}
                type="button"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  <path d="M4 7h4l2-3h4l2 3h4v13H4Z" />
                  <circle cx="12" cy="13" r="4" />
                </svg>
                {verification.status === 'SCANNING'
                  ? 'Cámara activa'
                  : 'Activar cámara'}
              </button>
              <button
                className={`${styles.button} ${styles.buttonSecondary}`}
                onClick={openFilePicker}
                type="button"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  <rect x="3" y="4" width="18" height="16" rx="2" />
                  <circle cx="8.5" cy="9" r="1.5" />
                  <path d="m4 18 5-5 4 4 2-2 5 4" />
                </svg>
                Cargar una imagen
              </button>
            </div>
          )}

          <input
            accept="image/*"
            aria-label="Seleccionar imagen con código QR"
            className={styles.fileInput}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0]
              event.currentTarget.value = ''
              if (file) void verification.scanImage(file)
            }}
            ref={fileInputRef}
            type="file"
          />
        </section>

        <footer className={styles.footer}>
          Experiencia operada por{' '}
          <a href={DEVELOPER_CREDIT.url} rel="noopener noreferrer" target="_blank">
            Avorel Core
          </a>
        </footer>
      </div>
    </main>
  )
}

export default GuestVerification

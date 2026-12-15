import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useMemo } from 'react'
import { COMPANION_ACCESS_INFO } from '../../../data/access-pass-guide'
import type { EventQueryValue } from '../../../domain/entities/event'
import type { RsvpInvitation } from '../../../domain/entities/rsvp'
import { validateRsvpName } from '../../../domain/usecases/rsvp-validation'
import AnimatedHeading from '../animated-heading/AnimatedHeading'
import DigitalAccessPass from '../access-pass/DigitalAccessPass'
import styles from './RsvpForm.module.scss'
import { useRsvpForm } from './use-rsvp-form'

interface RsvpFormProps {
  eventId: EventQueryValue
  invitedName: string | null
}

function resolveInvitation(
  eventId: EventQueryValue,
  invitedName: string | null,
): RsvpInvitation | null {
  if (invitedName === null || validateRsvpName(invitedName, 'nombre') !== null) {
    return null
  }

  return {
    eventId,
    invitedName,
  }
}

function formatCheckInTime(value: string): string {
  if (value === '') return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  return new Intl.DateTimeFormat('es-CO', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'America/Bogota',
  }).format(date)
}

function RsvpForm({ eventId, invitedName }: RsvpFormProps) {
  const invitation = useMemo(
    () => resolveInvitation(eventId, invitedName),
    [eventId, invitedName],
  )
  const form = useRsvpForm(invitation)
  const prefersReducedMotion = useReducedMotion()
  const loading = form.status === 'loading' || form.status === 'verifying-pass'
  const fields = [
    {
      key: 'firstName' as const,
      id: 'rsvp-first-name',
      label: 'Nombre',
      placeholder: 'Ingresa tu nombre',
      autoComplete: 'given-name',
      inputMode: 'text' as const,
    },
    {
      key: 'lastName' as const,
      id: 'rsvp-last-name',
      label: 'Apellido',
      placeholder: 'Ingresa tu apellido',
      autoComplete: 'family-name',
      inputMode: 'text' as const,
    },
    {
      key: 'documentNumber' as const,
      id: 'rsvp-document-number',
      label: 'Número de cédula',
      placeholder: 'Ingresa tu número de cédula',
      autoComplete: 'off',
      inputMode: 'numeric' as const,
    },
  ]

  if (form.status === 'success' || form.status === 'recovered') {
    if (form.accessPass !== null) {
      return (
        <DigitalAccessPass
          accessPass={form.accessPass}
          recovered={form.status === 'recovered'}
          persistenceWarning={form.persistenceWarning}
        />
      )
    }

    return (
      <motion.div
        aria-live="polite"
        animate={{ opacity: 1, y: 0 }}
        className={styles.result}
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.35 }}
      >
        <motion.svg
          aria-hidden="true"
          className={styles.successIcon}
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.5 }}
          viewBox="0 0 64 64"
          animate={{ opacity: 1, scale: 1 }}
          transition={{
            duration: prefersReducedMotion ? 0 : 0.45,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          <circle cx="32" cy="32" r="29" />
          <path d="m19 32 9 9 18-19" />
        </motion.svg>
        <AnimatedHeading level={3}>¡Estás en la lista!</AnimatedHeading>
        <p>Tu asistencia ha sido confirmada correctamente</p>
        <strong>Nos vemos en la pista de baile</strong>
      </motion.div>
    )
  }

  if (form.status === 'checked-in' && form.checkedInRegistration !== null) {
    const checkedInTime = formatCheckInTime(form.checkedInRegistration.checkedInAt)

    return (
      <motion.div
        aria-live="polite"
        animate={{ opacity: 1, y: 0 }}
        className={styles.result}
        data-event-id={form.checkedInRegistration.eventId}
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
      >
        <motion.svg
          aria-hidden="true"
          className={styles.successIcon}
          animate={{ opacity: 1, scale: 1 }}
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.5 }}
          viewBox="0 0 64 64"
        >
          <circle cx="32" cy="32" r="29" />
          <path d="m19 32 9 9 18-19" />
        </motion.svg>
        <p className={styles.eventStatus}>{form.checkedInRegistration.eventName}</p>
        <AnimatedHeading level={3}>¡Ya estás dentro!</AnimatedHeading>
        <p className={styles.guestName}>
          {form.checkedInRegistration.firstName} {form.checkedInRegistration.lastName}
        </p>
        <p>Tu entrada ya fue utilizada y tu ingreso se encuentra registrado.</p>
        {checkedInTime !== '' && (
          <p className={styles.checkInTime}>Ingreso registrado: {checkedInTime}</p>
        )}
        <strong>¡Disfruta la fiesta!</strong>
      </motion.div>
    )
  }

  if (
    form.status === 'verifying-pass' ||
    form.status === 'verification-error' ||
    form.status === 'verification-disabled'
  ) {
    const unavailable = form.status !== 'verifying-pass'
    return (
      <div aria-live="polite" className={styles.result}>
        {form.status === 'verifying-pass' ? (
          <>
            <span aria-hidden="true" className={styles.spinner} />
            <AnimatedHeading level={3}>Verificando tu entrada...</AnimatedHeading>
            <p>Consultando el estado actualizado de tu asistencia.</p>
          </>
        ) : (
          <>
            <AnimatedHeading level={3}>
              {form.status === 'verification-disabled'
                ? 'Servicio no disponible'
                : 'No pudimos verificar tu entrada'}
            </AnimatedHeading>
            <p>{form.message}</p>
            {form.status === 'verification-error' && (
              <p>
                Conservamos tu entrada guardada, pero no la mostraremos hasta confirmar
                su estado.
              </p>
            )}
            {unavailable && (
              <button
                className={styles.submit}
                onClick={form.retryAccessVerification}
                type="button"
              >
                Reintentar
              </button>
            )}
          </>
        )}
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <div className={styles.intro}>
        <p className={styles.eyebrow}>Registro de asistencia</p>
        <AnimatedHeading level={3}>Confirmar asistencia</AnimatedHeading>
        <p>Registra tus datos para estar en la lista del evento.</p>
      </div>

      {invitation === null ? (
        <div className={styles.invalidInvitation} role="status">
          <p>
            Este enlace no contiene el nombre de la invitación. Contacta a los
            organizadores para recibir tu enlace personalizado.
          </p>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.form
            aria-busy={loading}
            className={styles.form}
            key="rsvp-form"
            noValidate
            onSubmit={form.submit}
          >
            <motion.aside
              aria-labelledby="rsvp-before-title"
              className={styles.beforeConfirming}
              initial={prefersReducedMotion ? false : 'hidden'}
              variants={{
                hidden: {},
                visible: {
                  transition: {
                    staggerChildren: prefersReducedMotion ? 0 : 0.08,
                  },
                },
              }}
              viewport={{ once: true, amount: 0.2 }}
              whileInView="visible"
            >
              <motion.div
                className={styles.beforeHeading}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.45,
                  ease: [0.22, 1, 0.36, 1],
                }}
                variants={{
                  hidden: { opacity: 0, y: 16 },
                  visible: { opacity: 1, y: 0 },
                }}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 11v6m0-10h.01" />
                </svg>
                <h4 id="rsvp-before-title">Antes de confirmar</h4>
              </motion.div>
              <motion.p
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.45,
                  ease: [0.22, 1, 0.36, 1],
                }}
                variants={{
                  hidden: { opacity: 0, y: 16 },
                  visible: { opacity: 1, y: 0 },
                }}
              >
                Verifica tu nombre tal como aparece en tu invitación y completa tu
                apellido y número de cédula.
              </motion.p>
              <motion.p
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.45,
                  ease: [0.22, 1, 0.36, 1],
                }}
                variants={{
                  hidden: { opacity: 0, y: 16 },
                  visible: { opacity: 1, y: 0 },
                }}
              >
                Si tu invitación contiene únicamente tu nombre, no te preocupes, podrás
                completar tu apellido en el formulario.
              </motion.p>
              <motion.p
                className={styles.beforeNote}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.45,
                  ease: [0.22, 1, 0.36, 1],
                }}
                variants={{
                  hidden: { opacity: 0, y: 16 },
                  visible: { opacity: 1, y: 0 },
                }}
              >
                Recuerda que tu entrada es personal e intransferible.
              </motion.p>
            </motion.aside>

            <motion.aside
              aria-labelledby="rsvp-companion-title"
              className={styles.companionAccess}
              initial={prefersReducedMotion ? false : 'hidden'}
              variants={{
                hidden: {},
                visible: {
                  transition: {
                    staggerChildren: prefersReducedMotion ? 0 : 0.08,
                  },
                },
              }}
              viewport={{ once: true, amount: 0.2 }}
              whileInView="visible"
            >
                <motion.div
                className={styles.companionHeading}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.45,
                  ease: [0.22, 1, 0.36, 1],
                }}
                variants={{
                  hidden: { opacity: 0, y: 16 },
                  visible: { opacity: 1, y: 0 },
                }}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  <circle cx="9" cy="8" r="3" />
                  <path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4.6V20" />
                </svg>
                <h4 id="rsvp-companion-title">{COMPANION_ACCESS_INFO.title}</h4>
              </motion.div>
              <motion.p
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.45,
                  ease: [0.22, 1, 0.36, 1],
                }}
                variants={{
                  hidden: { opacity: 0, y: 16 },
                  visible: { opacity: 1, y: 0 },
                }}
              >
                {COMPANION_ACCESS_INFO.description}
              </motion.p>
              <motion.ol
                className={styles.companionSteps}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.45,
                  ease: [0.22, 1, 0.36, 1],
                }}
                variants={{
                  hidden: { opacity: 0, y: 16 },
                  visible: { opacity: 1, y: 0 },
                }}
              >
                {COMPANION_ACCESS_INFO.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </motion.ol>
              <motion.p
                className={styles.companionNote}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.45,
                  ease: [0.22, 1, 0.36, 1],
                }}
                variants={{
                  hidden: { opacity: 0, y: 16 },
                  visible: { opacity: 1, y: 0 },
                }}
              >
                {COMPANION_ACCESS_INFO.note}
              </motion.p>
            </motion.aside>

            <p className={styles.prefillNote}>
              Hemos completado tu nombre con los datos de tu invitación. Verifica que
              sean correctos y completa la información faltante.
            </p>
            <motion.div
              className={styles.fields}
              initial="hidden"
              animate="visible"
              variants={{
                hidden: {},
                visible: {
                  transition: { staggerChildren: prefersReducedMotion ? 0 : 0.08 },
                },
              }}
            >
              {fields.map((field) => {
                const error = form.fieldErrors[field.key]

                return (
                  <motion.div
                    className={styles.field}
                    key={field.key}
                    variants={{
                      hidden: prefersReducedMotion
                        ? { opacity: 1, y: 0 }
                        : { opacity: 0, y: 16 },
                      visible: {
                        opacity: 1,
                        y: 0,
                        transition: {
                          duration: prefersReducedMotion ? 0 : 0.45,
                          ease: [0.22, 1, 0.36, 1],
                        },
                      },
                    }}
                  >
                    <label htmlFor={field.id}>{field.label}</label>
                    <input
                      aria-describedby={error ? `${field.id}-error` : undefined}
                      aria-invalid={error ? 'true' : undefined}
                      autoComplete={field.autoComplete}
                      disabled={loading}
                      id={field.id}
                      inputMode={field.inputMode}
                      maxLength={field.key === 'documentNumber' ? 10 : 80}
                      name={field.key}
                      onChange={(event) =>
                        form.updateField(field.key, event.target.value)
                      }
                      placeholder={field.placeholder}
                      required
                      type="text"
                      value={form.values[field.key]}
                    />
                    {error && (
                      <p className={styles.fieldError} id={`${field.id}-error`}>
                        {error}
                      </p>
                    )}
                  </motion.div>
                )
              })}
            </motion.div>

            <div className={styles.consent}>
              <button
                aria-checked={form.consent}
                aria-describedby={
                  form.consentError ? 'rsvp-consent-error' : 'rsvp-privacy'
                }
                className={styles.consentControl}
                disabled={loading}
                onClick={form.toggleConsent}
                role="checkbox"
                type="button"
              >
                <span aria-hidden="true">
                  {form.consent ? (
                    <svg viewBox="0 0 16 16">
                      <path d="m3 8 3 3 7-7" />
                    </svg>
                  ) : null}
                </span>
                Acepto el tratamiento de mis datos personales para este registro.
              </button>
              {form.consentError && (
                <p className={styles.fieldError} id="rsvp-consent-error">
                  {form.consentError}
                </p>
              )}
            </div>

            <p className={styles.privacy} id="rsvp-privacy">
              Los anfitriones de Christmas Rooftop Experience gestionarán tu nombre,
              apellido y cédula exclusivamente para controlar el acceso y evitar
              duplicados. Se conservarán hasta dos días después del evento. Puedes
              solicitar información o la eliminación de tus datos al +57 3214984105.
            </p>

            {form.message && (
              <div
                className={
                  form.status === 'duplicate'
                    ? styles.duplicateMessage
                    : styles.formMessage
                }
                role={form.status === 'network-error' ? 'alert' : 'status'}
              >
                {form.status === 'duplicate' && <strong>{form.message}</strong>}
                {form.status === 'duplicate' ? (
                  <p>
                    Si los datos son tuyos, verifica que el nombre y apellido coincidan
                    con el registro existente.
                  </p>
                ) : (
                  <p>{form.message}</p>
                )}
              </div>
            )}

            <button
              className={styles.submit}
              disabled={loading || !form.consent}
              type="submit"
            >
              {loading && <span aria-hidden="true" className={styles.spinner} />}
              {loading ? 'Confirmando asistencia...' : 'Confirmar mi asistencia'}
            </button>
          </motion.form>
        </AnimatePresence>
      )}
    </div>
  )
}

export default RsvpForm

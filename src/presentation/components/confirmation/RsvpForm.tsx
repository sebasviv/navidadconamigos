import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import type { EventQueryValue } from '../../../domain/entities/event'
import type { RsvpInvitation } from '../../../domain/entities/rsvp'
import {
  cleanRsvpName,
  validateRsvpName,
} from '../../../domain/usecases/rsvp-validation'
import AnimatedHeading from '../animated-heading/AnimatedHeading'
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
    invitedName: cleanRsvpName(invitedName),
  }
}

function RsvpForm({ eventId, invitedName }: RsvpFormProps) {
  const invitation = resolveInvitation(eventId, invitedName)
  const form = useRsvpForm(invitation)
  const prefersReducedMotion = useReducedMotion()
  const loading = form.status === 'loading'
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

  if (form.status === 'success') {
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
            <motion.div
              className={styles.fields}
              initial="hidden"
              animate="visible"
              variants={{
                hidden: {},
                visible: {
                  transition: { staggerChildren: prefersReducedMotion ? 0 : 0.1 },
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
                          duration: prefersReducedMotion ? 0 : 0.5,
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
                  <p>No es necesario realizar el registro nuevamente.</p>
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

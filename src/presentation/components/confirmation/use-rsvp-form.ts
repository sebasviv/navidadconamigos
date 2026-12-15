import { useCallback, useState, type FormEvent } from 'react'
import type {
  RsvpFieldErrors,
  RsvpFieldValues,
  RsvpInvitation,
  RsvpResponse,
} from '../../../domain/entities/rsvp'
import {
  buildRsvpRegistration,
  INVITATION_MISMATCH_MESSAGE,
  matchesInvitation,
  validateRsvpFields,
} from '../../../domain/usecases/rsvp-validation'
import { registerRsvp, RsvpServiceError } from '../../../infrastructure/rsvp-service'

export type RsvpFormStatus =
  | 'idle'
  | 'loading'
  | 'success'
  | 'duplicate'
  | 'validation-error'
  | 'network-error'
  | 'invalid-invitation'

const EMPTY_VALUES: RsvpFieldValues = {
  firstName: '',
  lastName: '',
  documentNumber: '',
}

export function useRsvpForm(invitation: RsvpInvitation | null) {
  const [values, setValues] = useState<RsvpFieldValues>(EMPTY_VALUES)
  const [status, setStatus] = useState<RsvpFormStatus>('idle')
  const [fieldErrors, setFieldErrors] = useState<RsvpFieldErrors>({})
  const [message, setMessage] = useState('')
  const [consent, setConsent] = useState(false)
  const [consentError, setConsentError] = useState('')

  const updateField = useCallback(
    (field: keyof RsvpFieldValues, value: string) => {
      setValues((current) => ({
        ...current,
        [field]: field === 'documentNumber' ? value.replace(/\D/gu, '') : value,
      }))
      setFieldErrors((current) => ({ ...current, [field]: undefined }))

      if (status !== 'loading') {
        setStatus('idle')
        setMessage('')
      }
    },
    [status],
  )

  const toggleConsent = useCallback(() => {
    setConsent((current) => !current)
    setConsentError('')
  }, [])

  const applyResponse = useCallback((response: RsvpResponse) => {
    if (response.success && response.code === 'REGISTRATION_SUCCESS') {
      setStatus('success')
      setMessage(response.message)
      return
    }

    if (response.code === 'DUPLICATE_REGISTRATION') {
      setStatus('duplicate')
      setMessage(response.message)
      return
    }

    if (response.code === 'INVITATION_MISMATCH') {
      setStatus('validation-error')
      setMessage(INVITATION_MISMATCH_MESSAGE)
      return
    }

    if (response.code === 'INVALID_EVENT') {
      setStatus('invalid-invitation')
      setMessage('No pudimos identificar el evento de tu invitación.')
      return
    }

    setStatus('validation-error')
    setMessage(response.message || 'Verifica los datos ingresados.')
  }, [])

  const submit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      if (status === 'loading' || status === 'success') return

      if (invitation === null) {
        setStatus('invalid-invitation')
        setMessage(
          'Para registrarte, solicita a los organizadores un enlace con tu nombre.',
        )
        return
      }

      const errors = validateRsvpFields(values)
      setFieldErrors(errors)

      if (!consent) {
        setConsentError(
          'Debes autorizar el tratamiento de tus datos para confirmar la asistencia.',
        )
      }

      if (Object.keys(errors).length > 0 || !consent) {
        setStatus('validation-error')
        setMessage('Verifica los datos ingresados.')
        return
      }

      if (!matchesInvitation(values, invitation)) {
        setStatus('validation-error')
        setMessage(INVITATION_MISMATCH_MESSAGE)
        return
      }

      setStatus('loading')
      setMessage('')

      try {
        const response = await registerRsvp(buildRsvpRegistration(values, invitation))
        applyResponse(response)
      } catch (error) {
        setStatus('network-error')
        setMessage(
          error instanceof RsvpServiceError
            ? error.message
            : 'No pudimos completar tu registro. Inténtalo nuevamente.',
        )
      }
    },
    [applyResponse, consent, invitation, status, values],
  )

  return {
    consent,
    consentError,
    fieldErrors,
    message,
    status,
    submit,
    toggleConsent,
    updateField,
    values,
  }
}

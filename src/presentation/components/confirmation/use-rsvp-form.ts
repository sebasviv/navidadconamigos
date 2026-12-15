import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import type {
  CheckedInRegistration,
  DigitalAccessPass,
  RsvpFieldErrors,
  RsvpFieldValues,
  RsvpInvitation,
  RsvpResponse,
} from '../../../domain/entities/rsvp'
import {
  buildRsvpRegistration,
  cleanRsvpName,
  INVITATION_MISMATCH_MESSAGE,
  matchesInvitation,
  validateRsvpFields,
} from '../../../domain/usecases/rsvp-validation'
import {
  registerRsvp,
  RsvpServiceError,
  verifyAccess,
} from '../../../infrastructure/rsvp-service'
import {
  loadAccessPass,
  removeAccessPass,
  saveAccessPass,
} from '../../../infrastructure/access-pass-storage'

export type RsvpFormStatus =
  | 'idle'
  | 'loading'
  | 'success'
  | 'recovered'
  | 'checked-in'
  | 'verifying-pass'
  | 'verification-error'
  | 'verification-disabled'
  | 'duplicate'
  | 'validation-error'
  | 'network-error'
  | 'invalid-invitation'

function initialValues(invitation: RsvpInvitation | null): RsvpFieldValues {
  const [firstName = '', ...lastNameParts] = cleanRsvpName(
    invitation?.invitedName ?? '',
  ).split(' ')

  return {
    firstName,
    lastName: lastNameParts.join(' '),
    documentNumber: '',
  }
}

export function useRsvpForm(invitation: RsvpInvitation | null) {
  const [values, setValues] = useState<RsvpFieldValues>(() => initialValues(invitation))
  const [accessPass, setAccessPass] = useState<DigitalAccessPass | null>(() =>
    invitation === null ? null : loadAccessPass(invitation),
  )
  const [status, setStatus] = useState<RsvpFormStatus>(() =>
    accessPass === null ? 'idle' : 'verifying-pass',
  )
  const [checkedInRegistration, setCheckedInRegistration] =
    useState<CheckedInRegistration | null>(null)
  const [fieldErrors, setFieldErrors] = useState<RsvpFieldErrors>({})
  const [message, setMessage] = useState('')
  const [consent, setConsent] = useState(false)
  const [consentError, setConsentError] = useState('')
  const [persistenceWarning, setPersistenceWarning] = useState('')
  const verificationRequestRef = useRef(0)

  useEffect(() => {
    if (accessPass === null || status !== 'verifying-pass') return

    const requestId = verificationRequestRef.current + 1
    verificationRequestRef.current = requestId

    void verifyAccess(accessPass.accessToken)
      .then((response) => {
        if (verificationRequestRef.current !== requestId || invitation === null) {
          return
        }

        if (response.success && response.code === 'VALID_ACCESS' && response.guest) {
          const verifiedPass: DigitalAccessPass = {
            id: response.guest.id ?? accessPass.id,
            firstName: response.guest.firstName,
            lastName: response.guest.lastName,
            eventId: response.guest.eventId ?? accessPass.eventId,
            eventName: response.guest.eventName,
            accessToken: accessPass.accessToken,
          }
          setAccessPass(verifiedPass)
          if (!saveAccessPass(invitation, verifiedPass)) {
            setPersistenceWarning(
              'Tu entrada está disponible, pero el navegador no permitió guardarla para futuras visitas.',
            )
          }
          setStatus('success')
          return
        }

        if (response.code === 'ALREADY_CHECKED_IN' && response.guest?.checkedIn) {
          setCheckedInRegistration({
            id: response.guest.id ?? accessPass.id,
            firstName: response.guest.firstName,
            lastName: response.guest.lastName,
            eventId: response.guest.eventId ?? accessPass.eventId,
            eventName: response.guest.eventName,
            checkedInAt: response.guest.checkedInAt ?? '',
          })
          setStatus('checked-in')
          return
        }

        if (response.code === 'VERIFICATION_DISABLED') {
          setStatus('verification-disabled')
          setMessage(
            response.message ??
              'El sistema de verificación no está disponible en este momento.',
          )
          return
        }

        if (response.code === 'INVALID_ACCESS') {
          removeAccessPass(invitation)
          setAccessPass(null)
          setStatus('idle')
          setMessage(
            'La entrada guardada ya no es válida. Ingresa tus datos para recuperarla.',
          )
          return
        }

        setStatus('verification-error')
        setMessage(
          response.message ??
            'No pudimos verificar el estado actualizado de tu entrada. Inténtalo nuevamente.',
        )
      })
      .catch((error) => {
        if (verificationRequestRef.current !== requestId) return
        setStatus('verification-error')
        setMessage(
          error instanceof RsvpServiceError
            ? error.message
            : 'No pudimos verificar el estado actualizado de tu entrada. Inténtalo nuevamente.',
        )
      })

    return () => {
      if (verificationRequestRef.current === requestId) {
        verificationRequestRef.current += 1
      }
    }
  }, [accessPass, invitation, status])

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

  const applyResponse = useCallback(
    (response: RsvpResponse) => {
      if (
        response.success &&
        (response.code === 'REGISTRATION_SUCCESS' ||
          response.code === 'REGISTRATION_ALREADY_EXISTS')
      ) {
        if (
          invitation !== null &&
          typeof response.id === 'number' &&
          typeof response.firstName === 'string' &&
          typeof response.lastName === 'string' &&
          (response.eventId === 1 || response.eventId === 2) &&
          typeof response.eventName === 'string' &&
          typeof response.accessToken === 'string'
        ) {
          const newPass: DigitalAccessPass = {
            id: response.id,
            firstName: response.firstName,
            lastName: response.lastName,
            eventId: response.eventId,
            eventName: response.eventName,
            accessToken: response.accessToken,
          }
          setAccessPass(newPass)
          if (!saveAccessPass(invitation, newPass)) {
            setPersistenceWarning(
              'Tu entrada está disponible, pero el navegador no permitió guardarla para futuras visitas.',
            )
          }
        }
        setStatus(
          response.code === 'REGISTRATION_ALREADY_EXISTS' ? 'recovered' : 'success',
        )
        setMessage(response.message)
        return
      }

      if (response.code === 'GUEST_ALREADY_CHECKED_IN' && response.success) {
        if (
          typeof response.id !== 'number' ||
          typeof response.firstName !== 'string' ||
          typeof response.lastName !== 'string' ||
          (response.eventId !== 1 && response.eventId !== 2) ||
          typeof response.eventName !== 'string'
        ) {
          setStatus('validation-error')
          setMessage(
            'No pudimos procesar el estado de tu entrada. Inténtalo nuevamente.',
          )
          return
        }

        if (invitation !== null) removeAccessPass(invitation)
        setAccessPass(null)
        setCheckedInRegistration({
          id: response.id,
          firstName: response.firstName,
          lastName: response.lastName,
          eventId: response.eventId,
          eventName: response.eventName,
          checkedInAt:
            typeof response.checkedInAt === 'string' ? response.checkedInAt : '',
        })
        setStatus('checked-in')
        setMessage(response.message)
        return
      }

      if (response.code === 'REGISTRATION_MISMATCH') {
        setStatus('validation-error')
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
    },
    [invitation],
  )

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

  const retryAccessVerification = useCallback(() => {
    if (accessPass === null) return
    setMessage('')
    setStatus('verifying-pass')
  }, [accessPass])

  return {
    accessPass,
    checkedInRegistration,
    consent,
    consentError,
    fieldErrors,
    message,
    persistenceWarning,
    retryAccessVerification,
    status,
    submit,
    toggleConsent,
    updateField,
    values,
  }
}

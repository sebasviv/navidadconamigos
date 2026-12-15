import type {
  RsvpFieldErrors,
  RsvpFieldValues,
  RsvpInvitation,
  RsvpRegistration,
} from '../entities/rsvp'

export const MAX_RSVP_NAME_LENGTH = 80
export const MIN_DOCUMENT_LENGTH = 5
export const MAX_DOCUMENT_LENGTH = 10
export const INVITATION_MISMATCH_MESSAGE =
  'Los datos ingresados no corresponden a la persona invitada. Verifica tu nombre y apellido e inténtalo nuevamente.'

const NAME_PATTERN = /^[\p{L}\p{M} '’.-]+$/u
const DOCUMENT_PATTERN = /^\d+$/
const CONTROL_PATTERN = /[\p{Cc}\p{Cf}]/u
const ENYE_MARKER = '\uE000'

export function cleanRsvpName(value: string): string {
  return value.normalize('NFC').trim().replace(/\s+/gu, ' ')
}

export function normalizeName(value: string): string {
  return cleanRsvpName(value)
    .replace(/ñ/giu, ENYE_MARKER)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(new RegExp(ENYE_MARKER, 'gu'), 'ñ')
    .toLocaleLowerCase('es')
}

export function validateRsvpName(
  value: string,
  label: 'nombre' | 'apellido',
): string | null {
  const cleaned = cleanRsvpName(value)

  if (cleaned.length === 0) {
    return `El ${label} es obligatorio.`
  }

  if (CONTROL_PATTERN.test(value)) {
    return `El ${label} contiene caracteres no permitidos.`
  }

  if (Array.from(cleaned).length > MAX_RSVP_NAME_LENGTH) {
    return `El ${label} no puede superar ${MAX_RSVP_NAME_LENGTH} caracteres.`
  }

  if (!NAME_PATTERN.test(cleaned)) {
    return `El ${label} solo puede contener letras, espacios, guiones y apóstrofes.`
  }

  return null
}

export function validateDocumentNumber(value: string): string | null {
  const cleaned = value.trim()

  if (cleaned.length === 0) {
    return 'El número de cédula es obligatorio.'
  }

  if (CONTROL_PATTERN.test(value) || !DOCUMENT_PATTERN.test(cleaned)) {
    return 'El número de cédula solo puede contener dígitos.'
  }

  if (cleaned.length < MIN_DOCUMENT_LENGTH || cleaned.length > MAX_DOCUMENT_LENGTH) {
    return `El número de cédula debe tener entre ${MIN_DOCUMENT_LENGTH} y ${MAX_DOCUMENT_LENGTH} dígitos.`
  }

  return null
}

export function validateRsvpFields(values: RsvpFieldValues): RsvpFieldErrors {
  const errors: RsvpFieldErrors = {}
  const firstNameError = validateRsvpName(values.firstName, 'nombre')
  const lastNameError = validateRsvpName(values.lastName, 'apellido')
  const documentNumberError = validateDocumentNumber(values.documentNumber)

  if (firstNameError !== null) errors.firstName = firstNameError
  if (lastNameError !== null) errors.lastName = lastNameError
  if (documentNumberError !== null) errors.documentNumber = documentNumberError

  return errors
}

export function buildRsvpRegistration(
  values: RsvpFieldValues,
  invitation: RsvpInvitation,
): RsvpRegistration {
  return {
    action: 'register',
    firstName: cleanRsvpName(values.firstName),
    lastName: cleanRsvpName(values.lastName),
    documentNumber: values.documentNumber.trim(),
    eventId: invitation.eventId === '1' ? 1 : 2,
    invitedName: cleanRsvpName(invitation.invitedName),
  }
}

export function matchesInvitation(
  values: RsvpFieldValues,
  invitation: RsvpInvitation,
): boolean {
  const invitedName = normalizeName(invitation.invitedName)
  return (
    invitedName === normalizeName(values.firstName) ||
    invitedName === normalizeName(`${values.firstName} ${values.lastName}`)
  )
}

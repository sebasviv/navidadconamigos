import type {
  AccessResponse,
  AccessVerificationRequest,
  RsvpRegistration,
  RsvpResponse,
  VerifiedGuest,
} from '../domain/entities/rsvp'

const RSVP_RESPONSE_CODES = new Set([
  'REGISTRATION_SUCCESS',
  'REGISTRATION_ALREADY_EXISTS',
  'GUEST_ALREADY_CHECKED_IN',
  'REGISTRATION_MISMATCH',
  'DUPLICATE_REGISTRATION',
  'INVITATION_MISMATCH',
  'INVALID_EVENT',
  'VALIDATION_ERROR',
  'NAME_REVIEW_REQUIRED',
  'LOCK_TIMEOUT',
  'INTERNAL_ERROR',
])
const ACCESS_RESPONSE_CODES = new Set([
  'VALID_ACCESS',
  'CHECK_IN_SUCCESS',
  'ALREADY_CHECKED_IN',
  'INVALID_ACCESS',
  'VERIFICATION_DISABLED',
  'LOCK_TIMEOUT',
  'INTERNAL_ERROR',
])

export class RsvpServiceError extends Error {
  readonly kind: 'configuration' | 'network' | 'invalid-response'

  constructor(kind: 'configuration' | 'network' | 'invalid-response', message: string) {
    super(message)
    this.name = 'RsvpServiceError'
    this.kind = kind
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function hasOptionalString(candidate: Record<string, unknown>, key: string): boolean {
  return candidate[key] === undefined || typeof candidate[key] === 'string'
}

function isRsvpResponse(value: unknown): value is RsvpResponse {
  if (!isRecord(value)) return false

  return (
    typeof value.success === 'boolean' &&
    typeof value.code === 'string' &&
    RSVP_RESPONSE_CODES.has(value.code) &&
    typeof value.message === 'string' &&
    (value.id === undefined || typeof value.id === 'number') &&
    hasOptionalString(value, 'accessToken') &&
    hasOptionalString(value, 'firstName') &&
    hasOptionalString(value, 'lastName') &&
    (value.eventId === undefined || value.eventId === 1 || value.eventId === 2) &&
    hasOptionalString(value, 'eventName') &&
    (value.checkedIn === undefined || typeof value.checkedIn === 'boolean') &&
    hasOptionalString(value, 'checkedInAt')
  )
}

function isVerifiedGuest(value: unknown): value is VerifiedGuest {
  if (!isRecord(value)) return false

  return (
    (value.id === undefined || typeof value.id === 'number') &&
    typeof value.firstName === 'string' &&
    typeof value.lastName === 'string' &&
    (value.eventId === undefined || value.eventId === 1 || value.eventId === 2) &&
    typeof value.eventName === 'string' &&
    typeof value.checkedIn === 'boolean' &&
    (value.checkedInAt === undefined || typeof value.checkedInAt === 'string')
  )
}

function isAccessResponse(value: unknown): value is AccessResponse {
  if (!isRecord(value)) return false

  return (
    typeof value.success === 'boolean' &&
    typeof value.code === 'string' &&
    ACCESS_RESPONSE_CODES.has(value.code) &&
    (value.message === undefined || typeof value.message === 'string') &&
    (value.guest === undefined || isVerifiedGuest(value.guest)) &&
    (value.checkedInAt === undefined || typeof value.checkedInAt === 'string')
  )
}

async function postJson<T>(
  payload: RsvpRegistration | AccessVerificationRequest,
  isResponse: (value: unknown) => value is T,
  invalidResponseMessage: string,
  configurationMessage: string,
  networkMessage: string,
): Promise<T> {
  const apiUrl = import.meta.env.VITE_RSVP_API_URL

  if (typeof apiUrl !== 'string' || apiUrl.trim().length === 0) {
    throw new RsvpServiceError('configuration', configurationMessage)
  }

  let response: Response
  try {
    response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=UTF-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    })
  } catch {
    throw new RsvpServiceError('network', networkMessage)
  }

  let body: unknown
  try {
    body = await response.json()
  } catch {
    throw new RsvpServiceError('invalid-response', invalidResponseMessage)
  }

  if (!isResponse(body)) {
    throw new RsvpServiceError('invalid-response', invalidResponseMessage)
  }

  return body
}

export async function registerRsvp(payload: RsvpRegistration): Promise<RsvpResponse> {
  return postJson(
    payload,
    isRsvpResponse,
    'Recibimos una respuesta inválida. No pudimos confirmar tu registro.',
    'El formulario de confirmación no está disponible en este momento.',
    'No pudimos conectar con el registro. Verifica tu conexión e inténtalo nuevamente.',
  )
}

export async function verifyAccess(accessToken: string): Promise<AccessResponse> {
  return postJson(
    { action: 'verify', accessToken },
    isAccessResponse,
    'Recibimos una respuesta inválida. No pudimos verificar la entrada.',
    'El servicio de verificación no está disponible en este momento.',
    'No pudimos conectar con la verificación. Verifica tu conexión e inténtalo nuevamente.',
  )
}

export async function checkInAccess(accessToken: string): Promise<AccessResponse> {
  return postJson(
    { action: 'checkIn', accessToken },
    isAccessResponse,
    'Recibimos una respuesta inválida. No pudimos confirmar el ingreso.',
    'El servicio de verificación no está disponible en este momento.',
    'No pudimos conectar con la verificación. Verifica tu conexión e inténtalo nuevamente.',
  )
}

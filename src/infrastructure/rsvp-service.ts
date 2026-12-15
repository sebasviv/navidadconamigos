import type { RsvpRegistration, RsvpResponse } from '../domain/entities/rsvp'

const RESPONSE_CODES = new Set([
  'REGISTRATION_SUCCESS',
  'DUPLICATE_REGISTRATION',
  'INVITATION_MISMATCH',
  'INVALID_EVENT',
  'VALIDATION_ERROR',
  'NAME_REVIEW_REQUIRED',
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

function isRsvpResponse(value: unknown): value is RsvpResponse {
  if (typeof value !== 'object' || value === null) return false

  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.success === 'boolean' &&
    typeof candidate.code === 'string' &&
    RESPONSE_CODES.has(candidate.code) &&
    typeof candidate.message === 'string' &&
    (candidate.id === undefined || typeof candidate.id === 'number')
  )
}

export async function registerRsvp(payload: RsvpRegistration): Promise<RsvpResponse> {
  const apiUrl = import.meta.env.VITE_RSVP_API_URL

  if (typeof apiUrl !== 'string' || apiUrl.trim().length === 0) {
    throw new RsvpServiceError(
      'configuration',
      'El formulario de confirmación no está disponible en este momento.',
    )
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
    throw new RsvpServiceError(
      'network',
      'No pudimos conectar con el registro. Verifica tu conexión e inténtalo nuevamente.',
    )
  }

  let body: unknown
  try {
    body = await response.json()
  } catch {
    throw new RsvpServiceError(
      'invalid-response',
      'Recibimos una respuesta inválida. No pudimos confirmar tu registro.',
    )
  }

  if (!isRsvpResponse(body)) {
    throw new RsvpServiceError(
      'invalid-response',
      'Recibimos una respuesta inválida. No pudimos confirmar tu registro.',
    )
  }

  return body
}

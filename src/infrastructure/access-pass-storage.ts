import type { DigitalAccessPass, RsvpInvitation } from '../domain/entities/rsvp'
import { normalizeName } from '../domain/usecases/rsvp-validation'

const ACCESS_PASS_STORAGE_PREFIX = 'rooftop-access-pass:v1'

function isDigitalAccessPass(value: unknown): value is DigitalAccessPass {
  if (typeof value !== 'object' || value === null) return false

  const candidate = value as Record<string, unknown>
  return (
    Number.isSafeInteger(candidate.id) &&
    Number(candidate.id) > 0 &&
    typeof candidate.firstName === 'string' &&
    candidate.firstName.length > 0 &&
    typeof candidate.lastName === 'string' &&
    candidate.lastName.length > 0 &&
    (candidate.eventId === 1 || candidate.eventId === 2) &&
    typeof candidate.eventName === 'string' &&
    candidate.eventName.length > 0 &&
    typeof candidate.accessToken === 'string' &&
    candidate.accessToken.length > 0
  )
}

function buildStorageKey(invitation: RsvpInvitation): string {
  return `${ACCESS_PASS_STORAGE_PREFIX}:${invitation.eventId}:${encodeURIComponent(
    normalizeName(invitation.invitedName),
  )}`
}

export function loadAccessPass(invitation: RsvpInvitation): DigitalAccessPass | null {
  try {
    const savedValue = window.localStorage.getItem(buildStorageKey(invitation))
    if (savedValue === null) return null

    const parsedValue: unknown = JSON.parse(savedValue)
    if (
      !isDigitalAccessPass(parsedValue) ||
      String(parsedValue.eventId) !== invitation.eventId
    ) {
      return null
    }

    return parsedValue
  } catch {
    return null
  }
}

export function saveAccessPass(
  invitation: RsvpInvitation,
  accessPass: DigitalAccessPass,
): boolean {
  if (String(accessPass.eventId) !== invitation.eventId) return false

  try {
    window.localStorage.setItem(buildStorageKey(invitation), JSON.stringify(accessPass))
    return true
  } catch {
    return false
  }
}

export function removeAccessPass(invitation: RsvpInvitation): void {
  try {
    window.localStorage.removeItem(buildStorageKey(invitation))
  } catch {
    // The saved pass remains untrusted and will be verified again on the next load.
  }
}

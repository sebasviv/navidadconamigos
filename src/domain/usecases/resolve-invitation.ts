import type { EventCatalog, EventQueryValue, EventVariant } from '../entities/event'

export const MAX_GUEST_NAME_LENGTH = 80

function isEventQueryValue(value: string | null): value is EventQueryValue {
  return value === '1' || value === '2'
}

export interface InvitationResolution {
  event: EventVariant | null
  guestName: string | null
}

function normalizeCandidate(value: string | null): string | null {
  if (value === null) {
    return null
  }

  const normalized = value
    .normalize('NFC')
    .replace(/\s+/gu, ' ')
    .replace(/\p{Cc}/gu, '')
    .trim()

  return normalized.length > 0 ? normalized : null
}

function resolveGuestName(
  primaryName: string | null,
  aliasName: string | null,
): string | null {
  const candidate = normalizeCandidate(primaryName) ?? normalizeCandidate(aliasName)

  if (candidate === null || Array.from(candidate).length > MAX_GUEST_NAME_LENGTH) {
    return null
  }

  return candidate
}

export function resolveInvitation(
  eventValue: string | null,
  primaryGuestName: string | null,
  guestNameAlias: string | null,
  catalog: EventCatalog,
): InvitationResolution {
  const event = isEventQueryValue(eventValue) ? catalog.variants[eventValue] : null

  if (event === null) {
    return { event: null, guestName: null }
  }

  return {
    event,
    guestName: resolveGuestName(primaryGuestName, guestNameAlias),
  }
}

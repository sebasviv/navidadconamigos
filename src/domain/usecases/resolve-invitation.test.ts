import { describe, expect, it } from 'vitest'
import { EVENT_CATALOG } from '../../data/event-catalog'
import { parseInvitationQuery } from '../../core/parse-invitation-query'
import { MAX_GUEST_NAME_LENGTH, resolveInvitation } from './resolve-invitation'

function resolveSearch(search: string) {
  const parameters = parseInvitationQuery(search)

  return resolveInvitation(
    parameters.eventValue,
    parameters.primaryGuestName,
    parameters.guestNameAlias,
    EVENT_CATALOG,
  )
}

describe('resolveInvitation', () => {
  it('resolves each event and its corresponding WhatsApp group', () => {
    expect(resolveSearch('?evento=1').event?.whatsappUrl).toBe(
      'https://chat.whatsapp.com/JJPJFCaVdsX8KVshZ5xj7J',
    )
    expect(resolveSearch('?evento=2').event?.whatsappUrl).toBe(
      'https://chat.whatsapp.com/JQwh0dczIdDCSLwbmkZfzx',
    )
  })

  it('keeps the Christmas food instruction exclusive to Event 2', () => {
    expect(EVENT_CATALOG.variants['1']).not.toHaveProperty('additionalInstruction')
    expect(EVENT_CATALOG.variants['2'].additionalInstruction).toContain('buñuelos')
  })

  it('uses para before nombre and normalizes whitespace', () => {
    expect(resolveSearch('?evento=1&para=Ana++Mar%C3%ADa&nombre=Laura')).toEqual({
      event: EVENT_CATALOG.variants['1'],
      guestName: 'Ana María',
    })
  })

  it('uses nombre when para is empty', () => {
    expect(resolveSearch('?evento=2&para=+&nombre=Laura')).toEqual({
      event: EVENT_CATALOG.variants['2'],
      guestName: 'Laura',
    })
  })

  it('normalizes whitespace and removes non-display control characters', () => {
    expect(resolveSearch('?evento=1&para=Ana%09Mar%C3%ADa%00').guestName).toBe(
      'Ana María',
    )
  })

  it('shows a generic invitation for a missing or invalid event', () => {
    expect(resolveSearch('?para=Daniel')).toEqual({
      event: null,
      guestName: null,
    })
    expect(resolveSearch('?evento=&para=Daniel')).toEqual({
      event: null,
      guestName: null,
    })
    expect(resolveSearch('?evento=99&para=Daniel')).toEqual({
      event: null,
      guestName: null,
    })
  })

  it('omits personalization for a name longer than the supported limit', () => {
    const longName = 'A'.repeat(MAX_GUEST_NAME_LENGTH + 1)

    expect(resolveSearch(`?evento=1&para=${longName}`).guestName).toBeNull()
  })

  it('counts Unicode code points when checking the guest name limit', () => {
    const name = '🙂'.repeat(MAX_GUEST_NAME_LENGTH)

    expect(resolveSearch(`?evento=1&para=${encodeURIComponent(name)}`).guestName).toBe(
      name,
    )
  })
})

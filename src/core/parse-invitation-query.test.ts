import { describe, expect, it } from 'vitest'
import { parseInvitationQuery } from './parse-invitation-query'

describe('parseInvitationQuery', () => {
  it('decodes composed names, spaces, and accented characters', () => {
    expect(parseInvitationQuery('?evento=2&para=Mar%C3%ADa+Jos%C3%A9')).toEqual({
      eventValue: '2',
      primaryGuestName: 'María José',
      guestNameAlias: null,
    })
  })

  it('preserves empty values and reads the compatibility alias', () => {
    expect(parseInvitationQuery('evento=&para=&nombre=Laura')).toEqual({
      eventValue: '',
      primaryGuestName: '',
      guestNameAlias: 'Laura',
    })
  })

  it('does not throw when percent-encoded input is malformed', () => {
    expect(() => parseInvitationQuery('?evento=1&para=%E0%A4%A')).not.toThrow()
  })

  it('decodes a compound invitation name from para', () => {
    expect(
      parseInvitationQuery('?evento=2&para=Juan+Pablo+Garc%C3%ADa+M%C3%A9ndez'),
    ).toMatchObject({
      primaryGuestName: 'Juan Pablo García Méndez',
    })
  })
})

import { describe, expect, it } from 'vitest'
import {
  cleanRsvpName,
  matchesInvitation,
  normalizeName,
  validateRsvpFields,
} from './rsvp-validation'

describe('RSVP validation', () => {
  it('cleans composed names without changing accents or capitalization', () => {
    expect(cleanRsvpName('  Juan   Pablo ')).toBe('Juan Pablo')
    expect(cleanRsvpName('Sebastián  Viveros')).toBe('Sebastián Viveros')
  })

  it('normalizes case, accents, and whitespace for exact name matching', () => {
    expect(normalizeName('  Sebastián  ')).toBe(normalizeName('SEBASTIAN'))
    expect(normalizeName('Juan   Pablo')).toBe(normalizeName('juan pablo'))
    expect(
      matchesInvitation(
        {
          firstName: 'VÍCTOR',
          lastName: 'viveros',
          documentNumber: '12345678',
        },
        {
          eventId: '2',
          invitedName: 'Victor VIVEROS',
        },
      ),
    ).toBe(true)
  })

  it('preserves ñ and rejects partial or different names', () => {
    expect(normalizeName('Peña')).not.toBe(normalizeName('Pena'))
    expect(
      matchesInvitation(
        {
          firstName: 'Sebastian Andres',
          lastName: 'Viveros',
          documentNumber: '12345678',
        },
        {
          eventId: '2',
          invitedName: 'Sebastian',
        },
      ),
    ).toBe(false)
  })

  it.each([
    ['Sebastian', 'Sebastian', 'Viveros', true],
    ['Sebastian', 'Sebastián', 'García', true],
    ['Sebastian Viveros', 'Sebastian', 'Viveros', true],
    ['  JUAN   PABLO ', 'Juan Pablo', 'García Méndez', true],
    ['Juan Pablo García Méndez', 'Juan Pablo', 'García Méndez', true],
    ['Juan Pablo García', 'Juan Pablo', 'García Méndez', false],
    ['Sebastian Viveros', 'Sebastian', 'García', false],
    ['Pena', 'Peña', 'García', false],
  ])(
    'matches para=%s against %s %s exactly',
    (invitedName, firstName, lastName, expected) => {
      expect(
        matchesInvitation(
          { firstName, lastName, documentNumber: '12345678' },
          { eventId: '1', invitedName },
        ),
      ).toBe(expected)
    },
  )

  it.each(['', '1234', '12345678901', '123A456'])(
    'rejects invalid Colombian document value %s',
    (documentNumber) => {
      expect(
        validateRsvpFields({
          firstName: 'Sebastian',
          lastName: 'Viveros',
          documentNumber,
        }).documentNumber,
      ).toBeDefined()
    },
  )

  it('accepts Unicode names and a document number as a string', () => {
    expect(
      validateRsvpFields({
        firstName: "María-José D'Ávila",
        lastName: 'Gómez Peña',
        documentNumber: '0012345678',
      }),
    ).toEqual({})
  })
})

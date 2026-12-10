import { describe, expect, it } from 'vitest'
import { EVENT_CATALOG } from '../../data/event-catalog'
import { buildGoogleCalendarUrl } from './build-google-calendar-url'

describe('buildGoogleCalendarUrl', () => {
  it('encodes the selected event and shared schedule, location, and timezone', () => {
    const result = new URL(
      buildGoogleCalendarUrl(EVENT_CATALOG.variants['2'], EVENT_CATALOG.shared),
    )

    expect(result.origin + result.pathname).toBe(
      'https://calendar.google.com/calendar/render',
    )
    expect(result.searchParams.get('action')).toBe('TEMPLATE')
    expect(result.searchParams.get('text')).toBe('NOVENA BAILABLE')
    expect(result.searchParams.get('dates')).toBe('20261219T140000Z/20261220T054000Z')
    expect(result.searchParams.get('ctz')).toBe('America/Bogota')
    expect(result.searchParams.get('location')).toBe('Cl. 89a #21-31, Bogotá')
    expect(result.searchParams.get('details')).toBe(
      EVENT_CATALOG.variants['2'].description,
    )
  })

  it('rejects invalid event dates instead of creating a broken calendar link', () => {
    const invalidShared = {
      ...EVENT_CATALOG.shared,
      schedule: { ...EVENT_CATALOG.shared.schedule, startsAt: 'invalid' },
    }

    expect(() =>
      buildGoogleCalendarUrl(EVENT_CATALOG.variants['1'], invalidShared),
    ).toThrow(RangeError)
  })
})

import { describe, expect, it } from 'vitest'
import { EVENT_CATALOG } from '../../data/event-catalog'
import { getEventDurationHours } from './get-event-duration-hours'

describe('getEventDurationHours', () => {
  it('derives the event duration from its shared schedule', () => {
    expect(getEventDurationHours(EVENT_CATALOG.shared.schedule)).toBeCloseTo(
      15 + 40 / 60,
    )
  })

  it('rejects invalid or reversed schedules', () => {
    expect(() =>
      getEventDurationHours({
        ...EVENT_CATALOG.shared.schedule,
        startsAt: 'invalid',
      }),
    ).toThrow(RangeError)

    expect(() =>
      getEventDurationHours({
        ...EVENT_CATALOG.shared.schedule,
        startsAt: EVENT_CATALOG.shared.schedule.endsAt,
      }),
    ).toThrow(RangeError)
  })
})

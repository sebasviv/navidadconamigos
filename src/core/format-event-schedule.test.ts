import { describe, expect, it } from 'vitest'
import { EVENT_CATALOG } from '../data/event-catalog'
import { formatEventSchedule } from './format-event-schedule'

describe('formatEventSchedule', () => {
  it('formats the shared start and next-day end in the event timezone', () => {
    const result = formatEventSchedule(EVENT_CATALOG.shared.schedule)

    expect(result.startDate).toContain('20')
    expect(result.startDate).toContain('diciembre')
    expect(result.startTime).toContain('9:00')
    expect(result.endDate).toContain('21')
    expect(result.endDate).toContain('diciembre')
    expect(result.endTime).toContain('12:40')
  })

  it('rejects invalid schedule dates', () => {
    expect(() =>
      formatEventSchedule({
        ...EVENT_CATALOG.shared.schedule,
        startsAt: 'invalid',
      }),
    ).toThrow(RangeError)
  })
})

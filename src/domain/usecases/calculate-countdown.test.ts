import { describe, expect, it } from 'vitest'
import { calculateCountdown } from './calculate-countdown'

const startsAt = '2026-12-20T10:00:00-05:00'
const endsAt = '2026-12-21T02:00:00-05:00'
const startTimestamp = Date.parse(startsAt)
const endTimestamp = Date.parse(endsAt)

describe('calculateCountdown', () => {
  it('calculates non-negative countdown parts before the event', () => {
    const offsetSeconds = 2 * 86_400 + 3 * 3_600 + 4 * 60 + 5

    expect(
      calculateCountdown(startsAt, endsAt, startTimestamp - offsetSeconds * 1000),
    ).toEqual({
      status: 'before',
      remaining: { days: 2, hours: 3, minutes: 4, seconds: 5 },
    })
  })

  it('reports the event as active at the start boundary', () => {
    expect(calculateCountdown(startsAt, endsAt, startTimestamp)).toEqual({
      status: 'during',
      remaining: { days: 0, hours: 0, minutes: 0, seconds: 0 },
    })
  })

  it('reports the event as finished at the end boundary', () => {
    expect(calculateCountdown(startsAt, endsAt, endTimestamp)).toEqual({
      status: 'after',
      remaining: { days: 0, hours: 0, minutes: 0, seconds: 0 },
    })
  })

  it('rejects invalid or reversed event dates', () => {
    expect(() => calculateCountdown('invalid', endsAt)).toThrow(RangeError)
    expect(() => calculateCountdown(endsAt, startsAt)).toThrow(RangeError)
  })
})

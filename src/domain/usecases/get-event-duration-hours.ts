import type { EventSchedule } from '../entities/event'

const MILLISECONDS_PER_HOUR = 3_600_000

export function getEventDurationHours(schedule: EventSchedule): number {
  const startsAt = Date.parse(schedule.startsAt)
  const endsAt = Date.parse(schedule.endsAt)

  if (!Number.isFinite(startsAt) || !Number.isFinite(endsAt)) {
    throw new RangeError('Event schedule must contain valid dates.')
  }

  if (endsAt <= startsAt) {
    throw new RangeError('Event end must be later than event start.')
  }

  return (endsAt - startsAt) / MILLISECONDS_PER_HOUR
}

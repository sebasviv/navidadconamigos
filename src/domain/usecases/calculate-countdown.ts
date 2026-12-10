export type EventStatus = 'before' | 'during' | 'after'

export interface CountdownParts {
  days: number
  hours: number
  minutes: number
  seconds: number
}

export interface CountdownResult {
  status: EventStatus
  remaining: CountdownParts
}

function createEmptyCountdown(): CountdownParts {
  return { days: 0, hours: 0, minutes: 0, seconds: 0 }
}

function parseTimestamp(value: string, label: string): number {
  const timestamp = Date.parse(value)

  if (!Number.isFinite(timestamp)) {
    throw new RangeError(`${label} must be a valid date and time.`)
  }

  return timestamp
}

export function calculateCountdown(
  startsAt: string,
  endsAt: string,
  now: number = Date.now(),
): CountdownResult {
  const startTimestamp = parseTimestamp(startsAt, 'Event start')
  const endTimestamp = parseTimestamp(endsAt, 'Event end')

  if (endTimestamp <= startTimestamp) {
    throw new RangeError('Event end must be later than event start.')
  }

  if (!Number.isFinite(now)) {
    throw new RangeError('Current time must be a valid timestamp.')
  }

  if (now >= endTimestamp) {
    return { status: 'after', remaining: createEmptyCountdown() }
  }

  if (now >= startTimestamp) {
    return { status: 'during', remaining: createEmptyCountdown() }
  }

  const totalSeconds = Math.floor((startTimestamp - now) / 1000)
  const days = Math.floor(totalSeconds / 86_400)
  const hours = Math.floor((totalSeconds % 86_400) / 3_600)
  const minutes = Math.floor((totalSeconds % 3_600) / 60)
  const seconds = totalSeconds % 60

  return {
    status: 'before',
    remaining: { days, hours, minutes, seconds },
  }
}

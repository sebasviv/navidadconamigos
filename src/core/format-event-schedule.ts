import type { EventSchedule } from '../domain/entities/event'

export interface FormattedEventSchedule {
  startDate: string
  startTime: string
  endDate: string
  endTime: string
}

function parseEventDate(value: string, label: string): Date {
  const date = new Date(value)

  if (!Number.isFinite(date.getTime())) {
    throw new RangeError(`${label} must be a valid date and time.`)
  }

  return date
}

export function formatEventSchedule(schedule: EventSchedule): FormattedEventSchedule {
  const start = parseEventDate(schedule.startsAt, 'Event start')
  const end = parseEventDate(schedule.endsAt, 'Event end')
  const dateFormatter = new Intl.DateTimeFormat('es-CO', {
    day: 'numeric',
    month: 'long',
    timeZone: schedule.timeZone,
    weekday: 'long',
    year: 'numeric',
  })
  const timeFormatter = new Intl.DateTimeFormat('es-CO', {
    hour: 'numeric',
    hour12: true,
    minute: '2-digit',
    timeZone: schedule.timeZone,
  })

  return {
    startDate: dateFormatter.format(start),
    startTime: timeFormatter.format(start),
    endDate: dateFormatter.format(end),
    endTime: timeFormatter.format(end),
  }
}

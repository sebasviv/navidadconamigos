import type { EventVariant, SharedEventDetails } from '../entities/event'

const GOOGLE_CALENDAR_URL = 'https://calendar.google.com/calendar/render'

function formatUtcDate(value: string, label: string): string {
  const timestamp = Date.parse(value)

  if (!Number.isFinite(timestamp)) {
    throw new RangeError(`${label} must be a valid date and time.`)
  }

  return new Date(timestamp).toISOString().replace(/[-:]|\.\d{3}/gu, '')
}

export function buildGoogleCalendarUrl(
  event: EventVariant,
  shared: SharedEventDetails,
): string {
  const dates = [
    formatUtcDate(shared.schedule.startsAt, 'Event start'),
    formatUtcDate(shared.schedule.endsAt, 'Event end'),
  ].join('/')
  const parameters = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates,
    ctz: shared.schedule.timeZone,
    details: event.description,
    location: shared.address,
  })

  return `${GOOGLE_CALENDAR_URL}?${parameters.toString()}`
}

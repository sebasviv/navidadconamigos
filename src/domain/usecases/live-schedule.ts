import type { EventSchedule } from '../entities/event'
import type { DjSet, MusicSchedule } from '../entities/music-schedule'

export type LiveEventStatus = 'not-started' | 'live' | 'finished'
export type LiveScheduleStatus =
  'not-started' | 'live' | 'on-break' | 'finished' | 'empty'

export interface ScheduleBounds {
  readonly startsAt: number | null
  readonly endsAt: number | null
}

interface ParsedDjSet {
  readonly set: DjSet
  readonly startsAt: number
  readonly endsAt: number
}

function parseTimestamp(value: string, label: string): number {
  if (!/(?:Z|[+-]\d{2}:\d{2})$/u.test(value)) {
    throw new RangeError(`${label} must include an explicit UTC offset.`)
  }

  const timestamp = Date.parse(value)
  if (!Number.isFinite(timestamp)) {
    throw new RangeError(`${label} must be a valid date and time.`)
  }

  return timestamp
}

function validateCurrentTime(currentTime: number): void {
  if (!Number.isFinite(currentTime)) {
    throw new RangeError('Current time must be a valid timestamp.')
  }
}

function parseDjSet(set: DjSet): ParsedDjSet {
  const startsAt = parseTimestamp(set.startAt, `Start time for ${set.artistName}`)
  const endsAt = parseTimestamp(set.endAt, `End time for ${set.artistName}`)

  if (endsAt <= startsAt) {
    throw new RangeError(`End time for ${set.artistName} must be later than its start.`)
  }

  return { set, startsAt, endsAt }
}

function parseAndValidateSchedule(schedule: MusicSchedule): readonly ParsedDjSet[] {
  const ids = new Set<string>()
  let previousEnd: number | null = null

  return schedule.sets.map((set) => {
    if (!set.id || ids.has(set.id)) {
      throw new RangeError('DJ set identifiers must be non-empty and unique.')
    }

    ids.add(set.id)
    const parsedSet = parseDjSet(set)

    if (previousEnd !== null && parsedSet.startsAt < previousEnd) {
      throw new RangeError(
        `DJ set ${set.artistName} overlaps the previous performance.`,
      )
    }

    previousEnd = parsedSet.endsAt
    return parsedSet
  })
}

export function getEventStatus(
  eventSchedule: EventSchedule,
  currentTime: number = Date.now(),
): LiveEventStatus {
  validateCurrentTime(currentTime)
  const startsAt = parseTimestamp(eventSchedule.startsAt, 'Event start')
  const endsAt = parseTimestamp(eventSchedule.endsAt, 'Event end')

  if (endsAt <= startsAt) {
    throw new RangeError('Event end must be later than event start.')
  }

  if (currentTime < startsAt) return 'not-started'
  if (currentTime >= endsAt) return 'finished'
  return 'live'
}

export function getScheduleBounds(schedule: MusicSchedule): ScheduleBounds {
  const parsedSets = parseAndValidateSchedule(schedule)

  if (parsedSets.length === 0) {
    return { startsAt: null, endsAt: null }
  }

  return {
    startsAt: parsedSets[0]?.startsAt ?? null,
    endsAt: parsedSets[parsedSets.length - 1]?.endsAt ?? null,
  }
}

export function getCurrentDjSet(
  schedule: MusicSchedule,
  currentTime: number = Date.now(),
): DjSet | null {
  validateCurrentTime(currentTime)
  const currentSet = parseAndValidateSchedule(schedule).find(
    ({ startsAt, endsAt }) => currentTime >= startsAt && currentTime < endsAt,
  )

  return currentSet?.set ?? null
}

export function getNextDjSet(
  schedule: MusicSchedule,
  currentTime: number = Date.now(),
): DjSet | null {
  validateCurrentTime(currentTime)
  const nextSet = parseAndValidateSchedule(schedule).find(
    ({ startsAt }) => startsAt > currentTime,
  )

  return nextSet?.set ?? null
}

export function getScheduleStatus(
  schedule: MusicSchedule,
  currentTime: number = Date.now(),
): LiveScheduleStatus {
  validateCurrentTime(currentTime)
  const bounds = getScheduleBounds(schedule)

  if (bounds.startsAt === null || bounds.endsAt === null) return 'empty'
  if (currentTime < bounds.startsAt) return 'not-started'
  if (currentTime >= bounds.endsAt) return 'finished'
  if (getCurrentDjSet(schedule, currentTime) !== null) return 'live'
  return 'on-break'
}

export function getDjSetProgress(set: DjSet, currentTime: number = Date.now()): number {
  validateCurrentTime(currentTime)
  const { startsAt, endsAt } = parseDjSet(set)

  const progress = ((currentTime - startsAt) / (endsAt - startsAt)) * 100
  return Math.min(100, Math.max(0, progress))
}

export function getElapsedSetTime(
  set: DjSet,
  currentTime: number = Date.now(),
): number {
  validateCurrentTime(currentTime)
  const { startsAt, endsAt } = parseDjSet(set)

  return Math.min(endsAt - startsAt, Math.max(0, currentTime - startsAt))
}

export function getRemainingSetTime(
  set: DjSet,
  currentTime: number = Date.now(),
): number {
  validateCurrentTime(currentTime)
  const { endsAt } = parseDjSet(set)
  return Math.max(0, endsAt - currentTime)
}

export function getCompletedDjSets(
  schedule: MusicSchedule,
  currentTime: number = Date.now(),
): readonly DjSet[] {
  validateCurrentTime(currentTime)
  return parseAndValidateSchedule(schedule)
    .filter(({ endsAt }) => endsAt <= currentTime)
    .map(({ set }) => set)
}

export function getUpcomingDjSets(
  schedule: MusicSchedule,
  currentTime: number = Date.now(),
): readonly DjSet[] {
  validateCurrentTime(currentTime)
  return parseAndValidateSchedule(schedule)
    .filter(({ startsAt }) => startsAt > currentTime)
    .map(({ set }) => set)
}

export function getDjSetCount(schedule: MusicSchedule): number {
  parseAndValidateSchedule(schedule)
  return schedule.sets.length
}

export function getArtistCount(schedule: MusicSchedule): number {
  parseAndValidateSchedule(schedule)
  return new Set(schedule.sets.flatMap((set) => set.artists)).size
}

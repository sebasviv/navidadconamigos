import { describe, expect, it } from 'vitest'
import { EVENT_CATALOG } from '../../data/event-catalog'
import type { DjSet, MusicSchedule } from '../entities/music-schedule'
import {
  getArtistCount,
  getCompletedDjSets,
  getCurrentDjSet,
  getDjSetCount,
  getDjSetProgress,
  getElapsedSetTime,
  getEventStatus,
  getNextDjSet,
  getRemainingSetTime,
  getScheduleBounds,
  getScheduleStatus,
  getUpcomingDjSets,
} from './live-schedule'

const schedule = EVENT_CATALOG.shared.musicSchedule
const eventSchedule = EVENT_CATALOG.shared.schedule

function at(value: string): number {
  return Date.parse(value)
}

function set(id: string, startAt: string, endAt: string): DjSet {
  return {
    id,
    artistName: id,
    artists: [id],
    startAt,
    endAt,
    isBackToBack: false,
    isClosingSet: false,
  }
}

describe('live schedule', () => {
  it('derives the official timetable metrics from one data source', () => {
    expect(getDjSetCount(schedule)).toBe(13)
    expect(getArtistCount(schedule)).toBe(17)
    expect(schedule.sets.map(({ artistName }) => artistName)).toEqual([
      'IVAN',
      'DCI',
      'RICHARD NEEL',
      'MC BAUTISTA B2B DAVID Z.O.V.O',
      'ALEX SAINT B2B HACKSOUL',
      'DANI BASS',
      'OVI B2B LUQUE',
      'PASSENGER97 B2B SØTØ',
      'ALEJO CHAVES',
      'PAOLINE',
      '19 CLOUDS',
      'ZOFYEL',
      'WAYNE',
    ])
  })

  it('reports the complete schedule crossing midnight as one absolute interval', () => {
    expect(getScheduleBounds(schedule)).toEqual({
      startsAt: at('2026-12-20T09:00:00-05:00'),
      endsAt: at('2026-12-21T00:40:00-05:00'),
    })
  })

  it('resolves the event and schedule as not started before the official opening', () => {
    const beforeOpening = at('2026-12-20T08:59:59-05:00')

    expect(getEventStatus(eventSchedule, beforeOpening)).toBe('not-started')
    expect(getScheduleStatus(schedule, beforeOpening)).toBe('not-started')
    expect(getCurrentDjSet(schedule, beforeOpening)).toBeNull()
    expect(getNextDjSet(schedule, beforeOpening)?.artistName).toBe('IVAN')
    expect(getUpcomingDjSets(schedule, beforeOpening)).toHaveLength(13)
  })

  it('activates IVAN exactly at 09:00 and switches to DCI at 10:00', () => {
    const opening = at('2026-12-20T09:00:00-05:00')
    const firstTransition = at('2026-12-20T10:00:00-05:00')

    expect(getEventStatus(eventSchedule, opening)).toBe('live')
    expect(getCurrentDjSet(schedule, opening)?.artistName).toBe('IVAN')
    expect(getCurrentDjSet(schedule, firstTransition)?.artistName).toBe('DCI')
    expect(
      getCompletedDjSets(schedule, firstTransition).map(({ artistName }) => artistName),
    ).toEqual(['IVAN'])
  })

  it('switches DANI BASS to OVI B2B LUQUE at the exact boundary', () => {
    expect(getCurrentDjSet(schedule, at('2026-12-20T15:19:59-05:00'))?.artistName).toBe(
      'DANI BASS',
    )
    expect(getCurrentDjSet(schedule, at('2026-12-20T15:20:00-05:00'))?.artistName).toBe(
      'OVI B2B LUQUE',
    )
  })

  it('keeps WAYNE active after midnight and resolves the final set at 00:40', () => {
    expect(getCurrentDjSet(schedule, at('2026-12-20T23:00:00-05:00'))?.artistName).toBe(
      'WAYNE',
    )
    expect(getCurrentDjSet(schedule, at('2026-12-21T00:20:00-05:00'))?.artistName).toBe(
      'WAYNE',
    )
    expect(getNextDjSet(schedule, at('2026-12-21T00:20:00-05:00'))).toBeNull()
    expect(getCurrentDjSet(schedule, at('2026-12-21T00:40:00-05:00'))).toBeNull()
    expect(getScheduleStatus(schedule, at('2026-12-21T00:40:00-05:00'))).toBe(
      'finished',
    )
    expect(getEventStatus(eventSchedule, at('2026-12-21T00:40:00-05:00'))).toBe(
      'finished',
    )
    expect(getEventStatus(eventSchedule, at('2026-12-21T02:00:00-05:00'))).toBe(
      'finished',
    )
  })

  it('calculates elapsed, remaining, and clamped progress for a set', () => {
    const wayne = schedule.sets[schedule.sets.length - 1]
    if (!wayne) throw new Error('WAYNE set is required for this test.')
    const midway = at('2026-12-20T23:50:00-05:00')

    expect(getElapsedSetTime(wayne, midway)).toBe(50 * 60_000)
    expect(getRemainingSetTime(wayne, midway)).toBe(50 * 60_000)
    expect(getDjSetProgress(wayne, midway)).toBe(50)
    expect(getDjSetProgress(wayne, at('2026-12-20T22:00:00-05:00'))).toBe(0)
    expect(getDjSetProgress(wayne, at('2026-12-21T01:00:00-05:00'))).toBe(100)
    expect(getRemainingSetTime(wayne, at('2026-12-21T01:00:00-05:00'))).toBe(0)
  })

  it('represents a gap without inventing an active artist', () => {
    const gapSchedule = {
      ...schedule,
      sets: [
        set('first', '2026-12-20T09:00:00-05:00', '2026-12-20T10:00:00-05:00'),
        set('second', '2026-12-20T11:00:00-05:00', '2026-12-20T12:00:00-05:00'),
      ],
    } satisfies MusicSchedule
    const duringGap = at('2026-12-20T10:30:00-05:00')

    expect(getScheduleStatus(gapSchedule, duringGap)).toBe('on-break')
    expect(getCurrentDjSet(gapSchedule, duringGap)).toBeNull()
    expect(getNextDjSet(gapSchedule, duringGap)?.id).toBe('second')
  })

  it('supports an empty schedule', () => {
    const emptySchedule = { ...schedule, sets: [] } satisfies MusicSchedule

    expect(getScheduleBounds(emptySchedule)).toEqual({
      startsAt: null,
      endsAt: null,
    })
    expect(getScheduleStatus(emptySchedule, Date.now())).toBe('empty')
    expect(getCurrentDjSet(emptySchedule, Date.now())).toBeNull()
    expect(getNextDjSet(emptySchedule, Date.now())).toBeNull()
    expect(getCompletedDjSets(emptySchedule, Date.now())).toEqual([])
    expect(getUpcomingDjSets(emptySchedule, Date.now())).toEqual([])
  })

  it('rejects invalid timestamps, duplicate identifiers, and overlapping sets', () => {
    const invalidOffset = set(
      'invalid-offset',
      '2026-12-20T09:00:00',
      '2026-12-20T10:00:00-05:00',
    )
    const duplicated = set(
      'duplicate',
      '2026-12-20T09:00:00-05:00',
      '2026-12-20T10:00:00-05:00',
    )
    const overlapping = [
      set('first', '2026-12-20T09:00:00-05:00', '2026-12-20T10:30:00-05:00'),
      set('second', '2026-12-20T10:00:00-05:00', '2026-12-20T11:00:00-05:00'),
    ]

    expect(() =>
      getCurrentDjSet({ ...schedule, sets: [invalidOffset] }, Date.now()),
    ).toThrow(/explicit UTC offset/u)
    expect(() =>
      getCurrentDjSet({ ...schedule, sets: [duplicated, duplicated] }, Date.now()),
    ).toThrow(/unique/u)
    expect(() =>
      getCurrentDjSet({ ...schedule, sets: overlapping }, Date.now()),
    ).toThrow(/overlaps/u)
  })
})

import { useEffect, useMemo, useState } from 'react'
import type { EventSchedule } from '../../../../domain/entities/event'
import type { DjSet, MusicSchedule } from '../../../../domain/entities/music-schedule'
import {
  getCompletedDjSets,
  getCurrentDjSet,
  getDjSetProgress,
  getElapsedSetTime,
  getEventStatus,
  getNextDjSet,
  getRemainingSetTime,
  getScheduleStatus,
  getUpcomingDjSets,
  type LiveEventStatus,
  type LiveScheduleStatus,
} from '../../../../domain/usecases/live-schedule'

interface UseLiveScheduleOptions {
  getNow?: () => number
  intervalMs?: number
}

export interface LiveScheduleSnapshot {
  readonly completedSetIds: ReadonlySet<string>
  readonly currentSet: DjSet | null
  readonly elapsedSetTimeMs: number
  readonly eventStatus: LiveEventStatus
  readonly nextSet: DjSet | null
  readonly now: number
  readonly progress: number
  readonly remainingSetTimeMs: number
  readonly scheduleStatus: LiveScheduleStatus
  readonly upcomingSets: readonly DjSet[]
}

export interface TimetableLiveStatus {
  readonly completedSetIds: ReadonlySet<string>
  readonly currentSetId?: string
}

const DEFAULT_INTERVAL_MS = 1000
const systemNow = () => Date.now()

function useRefreshClock({
  getNow = systemNow,
  intervalMs = DEFAULT_INTERVAL_MS,
}: UseLiveScheduleOptions) {
  const [now, setNow] = useState(getNow)

  useEffect(() => {
    let intervalId: number | null = null

    function stop() {
      if (intervalId !== null) {
        window.clearInterval(intervalId)
        intervalId = null
      }
    }

    function refresh() {
      setNow(getNow())
    }

    function start() {
      if (intervalId === null && !document.hidden) {
        intervalId = window.setInterval(refresh, intervalMs)
      }
    }

    function handleVisibilityChange() {
      stop()
      if (!document.hidden) {
        refresh()
        start()
      }
    }

    start()
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      stop()
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [getNow, intervalMs])

  return now
}

export function useLiveSchedule(
  eventSchedule: EventSchedule,
  musicSchedule: MusicSchedule,
  options: UseLiveScheduleOptions = {},
): LiveScheduleSnapshot {
  const now = useRefreshClock(options)

  return useMemo(() => {
    const currentSet = getCurrentDjSet(musicSchedule, now)
    const completedSets = getCompletedDjSets(musicSchedule, now)

    return {
      completedSetIds: new Set(completedSets.map(({ id }) => id)),
      currentSet,
      elapsedSetTimeMs: currentSet ? getElapsedSetTime(currentSet, now) : 0,
      eventStatus: getEventStatus(eventSchedule, now),
      nextSet: getNextDjSet(musicSchedule, now),
      now,
      progress: currentSet ? getDjSetProgress(currentSet, now) : 0,
      remainingSetTimeMs: currentSet ? getRemainingSetTime(currentSet, now) : 0,
      scheduleStatus: getScheduleStatus(musicSchedule, now),
      upcomingSets: getUpcomingDjSets(musicSchedule, now),
    }
  }, [eventSchedule, musicSchedule, now])
}

function getTimetableStatus(
  musicSchedule: MusicSchedule,
  currentTime: number,
): TimetableLiveStatus {
  const currentSet = getCurrentDjSet(musicSchedule, currentTime)
  return {
    completedSetIds: new Set(
      getCompletedDjSets(musicSchedule, currentTime).map(({ id }) => id),
    ),
    currentSetId: currentSet?.id,
  }
}

function haveSameHighlights(
  previous: TimetableLiveStatus,
  next: TimetableLiveStatus,
): boolean {
  if (previous.currentSetId !== next.currentSetId) return false
  if (previous.completedSetIds.size !== next.completedSetIds.size) return false

  for (const id of previous.completedSetIds) {
    if (!next.completedSetIds.has(id)) return false
  }

  return true
}

export function useTimetableLiveStatus(
  musicSchedule: MusicSchedule,
  options: UseLiveScheduleOptions = {},
): TimetableLiveStatus {
  const { getNow = systemNow, intervalMs = DEFAULT_INTERVAL_MS } = options
  const [status, setStatus] = useState(() =>
    getTimetableStatus(musicSchedule, getNow()),
  )

  useEffect(() => {
    let intervalId: number | null = null

    function stop() {
      if (intervalId !== null) {
        window.clearInterval(intervalId)
        intervalId = null
      }
    }

    function refresh() {
      const nextStatus = getTimetableStatus(musicSchedule, getNow())
      setStatus((previous) =>
        haveSameHighlights(previous, nextStatus) ? previous : nextStatus,
      )
    }

    function start() {
      if (intervalId === null && !document.hidden) {
        intervalId = window.setInterval(refresh, intervalMs)
      }
    }

    function handleVisibilityChange() {
      stop()
      if (!document.hidden) {
        refresh()
        start()
      }
    }

    refresh()
    start()
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      stop()
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [getNow, intervalMs, musicSchedule])

  return status
}

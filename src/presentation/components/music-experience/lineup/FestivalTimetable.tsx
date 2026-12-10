import { useReducedMotion } from 'framer-motion'
import { useEffect, useMemo, useRef } from 'react'
import type { MusicSchedule } from '../../../../domain/entities/music-schedule'
import { useTimetableLiveStatus } from '../live-now/useLiveSchedule'
import TimetableRow, { type TimetableRowStatus } from './TimetableRow'
import styles from './lineup.module.scss'

interface FestivalTimetableProps {
  completedSetIds?: ReadonlySet<string>
  currentSetId?: string
  forceReveal?: boolean
  onLastRowAnimationComplete?: () => void
  schedule: MusicSchedule
}

function FestivalTimetable({
  completedSetIds,
  currentSetId,
  forceReveal = false,
  onLastRowAnimationComplete,
  schedule,
}: FestivalTimetableProps) {
  const prefersReducedMotion = useReducedMotion() ?? false
  const lastAnimationNotified = useRef(false)
  const lastRowIndex = schedule.sets.length - 1
  const liveStatus = useTimetableLiveStatus(schedule)
  const resolvedCompletedSetIds = completedSetIds ?? liveStatus.completedSetIds
  const resolvedCurrentSetId = currentSetId ?? liveStatus.currentSetId

  const rows = useMemo(
    () =>
      schedule.sets.map((set, index) => {
        const status: TimetableRowStatus =
          set.id === resolvedCurrentSetId
            ? 'live'
            : resolvedCompletedSetIds.has(set.id)
              ? 'completed'
              : 'upcoming'
        return { index, set, status }
      }),
    [resolvedCompletedSetIds, resolvedCurrentSetId, schedule.sets],
  )

  function notifyLastRowAnimationComplete() {
    if (lastAnimationNotified.current) return
    lastAnimationNotified.current = true
    onLastRowAnimationComplete?.()
  }

  useEffect(() => {
    if (prefersReducedMotion && rows.length > 0) {
      notifyLastRowAnimationComplete()
    }
  })

  return (
    <div className={styles.timetable}>
      <ol aria-label="Programación oficial de DJs" className={styles.timeline}>
        {rows.map(({ index, set, status }) => (
          <TimetableRow
            animationIndex={index}
            forceReveal={forceReveal}
            isLast={index === lastRowIndex}
            key={set.id}
            onAnimationComplete={notifyLastRowAnimationComplete}
            prefersReducedMotion={prefersReducedMotion}
            set={set}
            status={status}
          />
        ))}
      </ol>
    </div>
  )
}

export default FestivalTimetable

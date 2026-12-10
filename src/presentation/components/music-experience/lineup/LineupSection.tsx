import { useState } from 'react'
import type { MusicSchedule } from '../../../../domain/entities/music-schedule'
import {
  getArtistCount,
  getDjSetCount,
} from '../../../../domain/usecases/live-schedule'
import AnimatedHeading from '../../animated-heading/AnimatedHeading'
import WordReveal from '../../word-reveal/WordReveal'
import ClosingSet from './ClosingSet'
import FestivalTimetable from './FestivalTimetable'
import styles from './lineup.module.scss'

interface LineupSectionProps {
  completedSetIds?: ReadonlySet<string>
  currentSetId?: string
  forceReveal?: boolean
  forceRevealClosingSet?: boolean
  onLastRowAnimationComplete?: () => void
  schedule: MusicSchedule
}

function LineupSection({
  completedSetIds,
  currentSetId,
  forceReveal = false,
  forceRevealClosingSet = false,
  onLastRowAnimationComplete,
  schedule,
}: LineupSectionProps) {
  const [closingSetRevealed, setClosingSetRevealed] = useState(false)
  const closingSet = schedule.sets.find((set) => set.isClosingSet)
  const metrics = [
    { label: 'DJ SETS', value: getDjSetCount(schedule) },
    { label: 'ARTISTAS', value: getArtistCount(schedule) },
    { label: 'DANCEFLOOR', value: 1 },
  ] as const

  function revealClosingSet() {
    setClosingSetRevealed(true)
    onLastRowAnimationComplete?.()
  }

  return (
    <section aria-labelledby="lineup-title" className={styles.section} id="lineup">
      <div className={styles.header}>
        <p className={styles.eyebrow}>THE SOUND OF CHRISTMAS</p>
        <AnimatedHeading className={styles.title} id="lineup-title">
          Line-up
        </AnimatedHeading>
        <p className={styles.subtitle}>La Navidad tiene su propio ritmo.</p>
        <WordReveal
          className={styles.description}
          text="13 sets, diferentes sonidos y una sola pista. Prepárate para bailar desde la mañana hasta la madrugada."
        />
        <ul aria-label="Resumen del line-up" className={styles.metrics}>
          {metrics.map(({ label, value }) => (
            <li key={label}>
              <strong>{value}</strong>
              <span>{label}</span>
            </li>
          ))}
        </ul>
      </div>
      <FestivalTimetable
        completedSetIds={completedSetIds}
        currentSetId={currentSetId}
        forceReveal={forceReveal}
        onLastRowAnimationComplete={revealClosingSet}
        schedule={schedule}
      />
      {closingSet !== undefined && (
        <ClosingSet
          revealed={closingSetRevealed || forceRevealClosingSet || forceReveal}
          set={closingSet}
        />
      )}
    </section>
  )
}

export default LineupSection

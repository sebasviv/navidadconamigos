import type { DjSet } from '../../../../domain/entities/music-schedule'
import AnimatedEqualizer from './AnimatedEqualizer'
import LiveStatusIndicator from './LiveStatusIndicator'
import SetProgressBar from './SetProgressBar'
import styles from './live-now.module.scss'

interface CurrentDjCardProps {
  isInView: boolean
  progress: number
  remainingLabel: string
  set: DjSet
  timeFormatter: Intl.DateTimeFormat
}

function CurrentDjCard({
  isInView,
  progress,
  remainingLabel,
  set,
  timeFormatter,
}: CurrentDjCardProps) {
  const startTime = timeFormatter.format(new Date(set.startAt))
  const endTime = timeFormatter.format(new Date(set.endAt))

  return (
    <article className={styles.currentDjCard}>
      <div className={styles.currentCardTop}>
        <p className={styles.nowPlaying}>
          <LiveStatusIndicator active={isInView} />
          NOW PLAYING
        </p>
        <AnimatedEqualizer active={isInView} />
      </div>
      <h3 className={styles.currentArtist}>{set.artistName}</h3>
      <p className={styles.currentTime}>
        {startTime} — {endTime}
      </p>
      <SetProgressBar endTime={endTime} progress={progress} startTime={startTime} />
      <p className={styles.remainingTime}>Quedan {remainingLabel}</p>
    </article>
  )
}

export default CurrentDjCard

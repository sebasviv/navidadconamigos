import type { DjSet } from '../../../../domain/entities/music-schedule'
import styles from './live-now.module.scss'

interface UpcomingDjCardProps {
  isClosingSet: boolean
  nextSet?: DjSet | null
  timeUntilNext?: string
  timeFormatter: Intl.DateTimeFormat
}

function UpcomingDjCard({
  isClosingSet,
  nextSet,
  timeUntilNext,
  timeFormatter,
}: UpcomingDjCardProps) {
  if (isClosingSet) {
    return (
      <aside className={styles.upNextClosing}>
        <span>SPECIAL CLOSING SET</span>
        <strong>WAYNE cierra la programación musical.</strong>
        <p>Esta es la última presentación musical programada.</p>
      </aside>
    )
  }

  if (!nextSet) return null

  return (
    <aside className={styles.upNext}>
      <div>
        <span>UP NEXT</span>
        <strong>{nextSet.artistName}</strong>
      </div>
      <div className={styles.upNextTime}>
        <time dateTime={nextSet.startAt}>
          {timeFormatter.format(new Date(nextSet.startAt))}
        </time>
        {timeUntilNext && <small>Comienza en {timeUntilNext}</small>}
      </div>
    </aside>
  )
}

export default UpcomingDjCard

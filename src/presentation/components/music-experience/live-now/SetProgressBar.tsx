import styles from './live-now.module.scss'

interface SetProgressBarProps {
  endTime: string
  progress: number
  startTime: string
}

function SetProgressBar({ endTime, progress, startTime }: SetProgressBarProps) {
  const clampedProgress = Math.min(100, Math.max(0, progress))

  return (
    <div className={styles.progressSection}>
      <div className={styles.progressTimes}>
        <time>{startTime}</time>
        <span>{Math.round(clampedProgress)}%</span>
        <time>{endTime}</time>
      </div>
      <div
        aria-label="Progreso de la presentación"
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={Math.round(clampedProgress)}
        className={styles.progressTrack}
        role="progressbar"
      >
        <span style={{ width: `${clampedProgress}%` }} />
      </div>
    </div>
  )
}

export default SetProgressBar

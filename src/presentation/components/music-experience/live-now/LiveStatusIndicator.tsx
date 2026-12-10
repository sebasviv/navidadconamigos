import styles from './live-now.module.scss'

interface LiveStatusIndicatorProps {
  active: boolean
}

function LiveStatusIndicator({ active }: LiveStatusIndicatorProps) {
  return (
    <span
      aria-hidden="true"
      className={styles.liveIndicator}
      data-active={active ? 'true' : 'false'}
    />
  )
}

export default LiveStatusIndicator

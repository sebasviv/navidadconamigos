import styles from './live-now.module.scss'

interface AnimatedEqualizerProps {
  active: boolean
}

function AnimatedEqualizer({ active }: AnimatedEqualizerProps) {
  return (
    <span
      aria-hidden="true"
      className={styles.equalizer}
      data-active={active ? 'true' : 'false'}
    >
      {Array.from({ length: 6 }, (_, index) => (
        <span key={index} />
      ))}
    </span>
  )
}

export default AnimatedEqualizer

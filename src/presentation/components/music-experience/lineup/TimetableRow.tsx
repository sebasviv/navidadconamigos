import { motion, type AnimationDefinition } from 'framer-motion'
import type { DjSet } from '../../../../domain/entities/music-schedule'
import styles from './lineup.module.scss'

export type TimetableRowStatus = 'completed' | 'live' | 'upcoming'

interface TimetableRowProps {
  animationIndex: number
  forceReveal: boolean
  isLast: boolean
  onAnimationComplete?: () => void
  prefersReducedMotion: boolean
  set: DjSet
  status: TimetableRowStatus
}

const TIME_FORMATTER = new Intl.DateTimeFormat('es-CO', {
  hour: '2-digit',
  hourCycle: 'h23',
  minute: '2-digit',
  timeZone: 'America/Bogota',
})

const rowVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: ({ forceReveal, index }: { forceReveal: boolean; index: number }) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: forceReveal ? 0 : (index % 3) * 0.12,
      duration: forceReveal ? 0 : 0.55,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  }),
}

function formatTime(timestamp: string): string {
  return TIME_FORMATTER.format(new Date(timestamp))
}

function ArtistName({ name }: { name: string }) {
  return (
    <>
      {name.split(/(B2B)/u).map((part, index) =>
        part === 'B2B' ? (
          <span className={styles.backToBack} key={`${part}-${index}`}>
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  )
}

function TimetableRow({
  animationIndex,
  forceReveal,
  isLast,
  onAnimationComplete,
  prefersReducedMotion,
  set,
  status,
}: TimetableRowProps) {
  function handleAnimationComplete(definition: AnimationDefinition) {
    if (isLast && definition === 'visible') onAnimationComplete?.()
  }

  return (
    <motion.li
      className={styles.row}
      animate={forceReveal ? 'visible' : undefined}
      custom={{ forceReveal, index: animationIndex }}
      data-status={status}
      initial={prefersReducedMotion || forceReveal ? false : 'hidden'}
      onAnimationComplete={handleAnimationComplete}
      variants={rowVariants}
      viewport={{ amount: 0.3, once: true }}
      whileInView={prefersReducedMotion || forceReveal ? undefined : 'visible'}
    >
      <div className={styles.scheduleTime}>
        <time dateTime={set.startAt}>{formatTime(set.startAt)}</time>
        <time className={styles.endTime} dateTime={set.endAt}>
          {formatTime(set.endAt)}
        </time>
        {set.isClosingSet && <span className={styles.nextDay}>DOM 20 DIC</span>}
      </div>
      <div aria-hidden="true" className={styles.timelineMarker}>
        <span />
      </div>
      <div className={styles.artistContent}>
        <div className={styles.artistLine}>
          <p className={styles.artistName}>
            <ArtistName name={set.artistName} />
          </p>
          {status === 'completed' && <span className={styles.completedIcon}>✓</span>}
          {status === 'live' && <span className={styles.activityDot} />}
        </div>
        {set.isClosingSet && (
          <span className={styles.closingLabel}>Special Closing Set</span>
        )}
        {status !== 'upcoming' && (
          <span className={styles.statusLabel}>
            {status === 'live' ? 'En vivo' : 'Finalizado'}
          </span>
        )}
      </div>
    </motion.li>
  )
}

export default TimetableRow

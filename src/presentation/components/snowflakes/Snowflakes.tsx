import { useEffect, useRef, useState, type CSSProperties } from 'react'
import styles from './Snowflakes.module.scss'

type SnowflakeStyle = CSSProperties & {
  '--drift-x': string
  '--drift-y': string
}

function randomBetween(min: number, max: number) {
  return min + Math.random() * (max - min)
}

function createSnowflakes(): SnowflakeStyle[] {
  return Array.from({ length: 20 }, () => ({
    left: `${randomBetween(2, 98)}%`,
    top: `${randomBetween(2, 98)}%`,
    width: `${randomBetween(8, 14)}px`,
    animationDuration: `${randomBetween(3, 6)}s`,
    animationDelay: `${-randomBetween(0, 15)}s`,
    '--drift-x': `${randomBetween(-12, 12)}px`,
    '--drift-y': `${randomBetween(-10, 10)}px`,
  }))
}

function Snowflakes() {
  const layerRef = useRef<HTMLDivElement>(null)
  const [snowflakes] = useState(createSnowflakes)

  useEffect(() => {
    const layer = layerRef.current
    if (!layer) return

    if (!('IntersectionObserver' in window)) {
      layer.dataset.active = 'true'
      return
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry) layer.dataset.active = String(entry.isIntersecting)
    })
    observer.observe(layer)
    return () => observer.disconnect()
  }, [])

  return (
    <div aria-hidden="true" className={styles.layer} ref={layerRef}>
      {snowflakes.map((style, index) => (
        <span className={styles.snowflake} key={index} style={style} />
      ))}
    </div>
  )
}

export default Snowflakes

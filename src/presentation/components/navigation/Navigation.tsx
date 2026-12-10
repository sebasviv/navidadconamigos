import { useEffect, useMemo, useState } from 'react'
import styles from './Navigation.module.scss'

interface NavigationProps {
  hasEvent: boolean
}

const START = {
  id: 'hero',
  label: 'Inicio',
  icon: 'M3 10 12 3l9 7M5 9v11h14V9M9 20v-6h6v6',
} as const

const EVENT_SECTIONS = [
  { id: 'plan', label: 'El plan', icon: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5' },
  {
    id: 'lineup',
    label: 'Line-up',
    icon: 'M9 18V5l10-2v13M9 9l10-2M6.5 21A2.5 2.5 0 1 0 6.5 16a2.5 2.5 0 0 0 0 5Zm10-3a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  },
] as const

const CONFIRMATION = {
  id: 'confirmation',
  label: 'Cómo asistir',
  icon: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM8 12l3 3 5-6',
} as const

function Navigation({ hasEvent }: NavigationProps) {
  const [activeId, setActiveId] = useState<string>('hero')
  const sections = useMemo(
    () => [START, ...(hasEvent ? EVENT_SECTIONS : []), CONFIRMATION],
    [hasEvent],
  )

  useEffect(() => {
    let frameId: number | null = null

    function updateActiveSection() {
      frameId = null
      const elements = sections
        .map((section) => document.getElementById(section.id))
        .filter((section): section is HTMLElement => section !== null)
      const threshold = window.innerHeight * 0.35
      const atPageEnd =
        document.documentElement.scrollHeight > window.innerHeight &&
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      const current = [...elements]
        .reverse()
        .find(
          (section) => atPageEnd || section.getBoundingClientRect().top <= threshold,
        )
      setActiveId(current?.id ?? 'hero')
    }

    function scheduleUpdate() {
      if (frameId === null) {
        frameId = window.requestAnimationFrame(updateActiveSection)
      }
    }

    updateActiveSection()
    window.addEventListener('scroll', scheduleUpdate, { passive: true })
    window.addEventListener('resize', scheduleUpdate)
    return () => {
      window.removeEventListener('scroll', scheduleUpdate)
      window.removeEventListener('resize', scheduleUpdate)
      if (frameId !== null) window.cancelAnimationFrame(frameId)
    }
  }, [sections])

  return (
    <nav aria-label="Navegación de la invitación" className={styles.navigation}>
      <ul className={styles.list}>
        {sections.map((section) => (
          <li key={section.id}>
            <a
              aria-current={activeId === section.id ? 'location' : undefined}
              aria-label={section.label}
              href={`#${section.id}`}
              title={section.label}
            >
              <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
                <path
                  d={section.icon}
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.8"
                />
              </svg>
              <span>{section.label}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export default Navigation

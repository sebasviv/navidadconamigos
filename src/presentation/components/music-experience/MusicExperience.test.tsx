import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EVENT_CATALOG } from '../../../data/event-catalog'
import MusicExperience from './MusicExperience'
import { revealMusicExperience } from './music-experience-events'

const motion = vi.hoisted(() => ({ animate: vi.fn() }))

vi.mock('framer-motion', async (importOriginal) => ({
  ...(await importOriginal<typeof import('framer-motion')>()),
  animate: motion.animate,
}))

let musicObserver: IntersectionObserverCallback | undefined
const disconnect = vi.fn()

class MockIntersectionObserver {
  private callback: IntersectionObserverCallback

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback
  }

  observe(element: Element) {
    if (element.id === 'music') musicObserver = this.callback
  }

  unobserve() {}
  disconnect = disconnect
}

function setMusicVisible(isIntersecting: boolean) {
  if (!musicObserver) throw new Error('Music section was not observed')
  musicObserver(
    [{ isIntersecting } as IntersectionObserverEntry],
    {} as IntersectionObserver,
  )
}

describe('MusicExperience', () => {
  beforeEach(() => {
    musicObserver = undefined
    motion.animate.mockReset()
    disconnect.mockReset()
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows the configured genres followed by the official lineup', () => {
    render(
      <MusicExperience
        eventSchedule={EVENT_CATALOG.shared.schedule}
        genres={EVENT_CATALOG.shared.musicGenres}
        schedule={EVENT_CATALOG.shared.musicSchedule}
      />,
    )

    for (const genre of EVENT_CATALOG.shared.musicGenres) {
      expect(screen.getByText(genre)).toBeInTheDocument()
    }

    expect(screen.getByText('DJs en vivo')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Line-up' })).toBeInTheDocument()
  })

  it('starts staggered pulses on entry and pauses and resumes them with visibility', () => {
    const controls = EVENT_CATALOG.shared.musicGenres.map(() => ({
      pause: vi.fn(),
      play: vi.fn(),
      cancel: vi.fn(),
    }))
    controls.forEach((control) => motion.animate.mockReturnValueOnce(control))
    const { unmount } = render(
      <MusicExperience
        eventSchedule={EVENT_CATALOG.shared.schedule}
        genres={EVENT_CATALOG.shared.musicGenres}
        schedule={EVENT_CATALOG.shared.musicSchedule}
      />,
    )

    expect(motion.animate).not.toHaveBeenCalled()
    act(() => setMusicVisible(true))
    expect(motion.animate).toHaveBeenCalledTimes(controls.length)
    controls.forEach((control, index) => {
      expect(motion.animate.mock.calls[index]?.[2]).toMatchObject({
        duration: 2.4,
        delay: index * 0.35,
        ease: 'easeInOut',
        repeat: Infinity,
      })
      expect(control.play).not.toHaveBeenCalled()
    })

    act(() => setMusicVisible(false))
    controls.forEach((control) => expect(control.pause).toHaveBeenCalledOnce())
    act(() => setMusicVisible(true))
    controls.forEach((control) => expect(control.play).toHaveBeenCalledOnce())
    expect(motion.animate).toHaveBeenCalledTimes(controls.length)

    unmount()
    expect(disconnect).toHaveBeenCalled()
    controls.forEach((control) => expect(control.cancel).toHaveBeenCalledOnce())
  })

  it('disables the pulse when reduced motion is enabled', () => {
    let onChange: ((event: MediaQueryListEvent) => void) | undefined
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: (_type: string, listener: typeof onChange) => {
        onChange = listener
      },
      removeEventListener: vi.fn(),
    }))
    const control = { pause: vi.fn(), play: vi.fn(), cancel: vi.fn() }
    motion.animate.mockReturnValue(control)
    render(
      <MusicExperience
        eventSchedule={EVENT_CATALOG.shared.schedule}
        genres={EVENT_CATALOG.shared.musicGenres}
        schedule={EVENT_CATALOG.shared.musicSchedule}
      />,
    )

    act(() => setMusicVisible(true))
    expect(motion.animate).toHaveBeenCalled()
    act(() => onChange?.({ matches: true } as MediaQueryListEvent))
    expect(control.cancel).toHaveBeenCalled()
    expect(disconnect).toHaveBeenCalled()
  })

  it('reveals pending music content for direct navigation to Live Now', () => {
    render(
      <MusicExperience
        eventSchedule={EVENT_CATALOG.shared.schedule}
        genres={EVENT_CATALOG.shared.musicGenres}
        schedule={EVENT_CATALOG.shared.musicSchedule}
      />,
    )

    const closingSet = screen.getByRole('article', {
      name: 'Special Closing Set de WAYNE',
    })
    act(() => revealMusicExperience())

    expect(closingSet).toHaveAttribute('data-revealed', 'true')
  })
})

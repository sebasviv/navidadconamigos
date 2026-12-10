import { act, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AnimatedHeading from './AnimatedHeading'

const reducedMotion = vi.hoisted(() => ({ value: false }))

vi.mock('framer-motion', async (importOriginal) => ({
  ...(await importOriginal<typeof import('framer-motion')>()),
  useReducedMotion: () => reducedMotion.value,
}))

describe('AnimatedHeading', () => {
  afterEach(() => {
    reducedMotion.value = false
    vi.unstubAllGlobals()
  })

  it('reveals a heading when it enters the viewport and keeps it visible', async () => {
    let callback: IntersectionObserverCallback | undefined
    class MockIntersectionObserver {
      constructor(observerCallback: IntersectionObserverCallback) {
        callback = observerCallback
      }

      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)

    render(<AnimatedHeading id="title">Título</AnimatedHeading>)
    const heading = screen.getByRole('heading', { level: 2, name: 'Título' })
    const rect = heading.getBoundingClientRect()
    const entry: IntersectionObserverEntry = {
      target: heading,
      isIntersecting: true,
      boundingClientRect: rect,
      intersectionRatio: 1,
      intersectionRect: rect,
      rootBounds: null,
      time: 0,
    }
    expect(heading).toHaveStyle({ opacity: '0' })
    expect(callback).toBeDefined()

    act(() => {
      callback?.(
        [entry],
        {} as IntersectionObserver,
      )
    })

    await waitFor(() => expect(heading).toHaveStyle({ opacity: '1' }), {
      timeout: 2000,
    })
    act(() => {
      callback?.(
        [{ ...entry, isIntersecting: false, intersectionRatio: 0 }],
        {} as IntersectionObserver,
      )
    })
    expect(heading).toHaveStyle({ opacity: '1' })
  })

  it('shows a level-three heading immediately when motion is reduced', () => {
    reducedMotion.value = true
    render(<AnimatedHeading level={3}>Subtítulo</AnimatedHeading>)

    const heading = screen.getByRole('heading', { level: 3, name: 'Subtítulo' })
    expect(heading).not.toHaveStyle({ opacity: '0' })
    expect(heading.style.transform).toBe('')
  })
})

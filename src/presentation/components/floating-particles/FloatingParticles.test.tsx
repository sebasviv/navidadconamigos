import { act, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import FloatingParticles from './FloatingParticles'

const reducedMotion = vi.hoisted(() => ({ value: false }))

vi.mock('framer-motion', async (importOriginal) => ({
  ...(await importOriginal<typeof import('framer-motion')>()),
  useReducedMotion: () => reducedMotion.value,
}))

describe('FloatingParticles', () => {
  beforeEach(() => {
    reducedMotion.value = false
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'visible',
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('keeps generated particle styles stable across parent renders', () => {
    let handleIntersection: IntersectionObserverCallback | undefined
    const observe = vi.fn()
    const disconnect = vi.fn()

    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: IntersectionObserverCallback) {
          handleIntersection = callback
        }

        observe = observe
        disconnect = disconnect
      },
    )

    const { container, rerender, unmount } = render(<FloatingParticles />)
    const layer = container.firstElementChild
    const firstStyle = layer?.firstElementChild?.getAttribute('style')

    expect(layer).toHaveAttribute('aria-hidden', 'true')
    expect(layer?.children).toHaveLength(32)
    expect(observe).toHaveBeenCalledWith(layer)

    rerender(<FloatingParticles />)
    expect(layer?.firstElementChild).toHaveAttribute('style', firstStyle)

    act(() => {
      handleIntersection?.(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      )
    })
    expect(layer).toHaveAttribute('data-active', 'true')

    unmount()
    expect(disconnect).toHaveBeenCalledOnce()
  })

  it('pauses while the document is hidden and when disabled', () => {
    let handleIntersection: IntersectionObserverCallback | undefined

    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: IntersectionObserverCallback) {
          handleIntersection = callback
        }

        observe() {}
        disconnect() {}
      },
    )

    const { container, rerender } = render(<FloatingParticles />)
    const layer = container.firstElementChild

    act(() => {
      handleIntersection?.(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      )
    })
    expect(layer).toHaveAttribute('data-active', 'true')

    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'hidden',
    })
    act(() => document.dispatchEvent(new Event('visibilitychange')))
    expect(layer).toHaveAttribute('data-active', 'false')

    rerender(<FloatingParticles enabled={false} />)
    expect(layer).toHaveAttribute('data-active', 'false')
  })

  it('does not render particles when reduced motion is preferred', () => {
    reducedMotion.value = true

    const { container } = render(<FloatingParticles />)

    expect(container).toBeEmptyDOMElement()
  })
})

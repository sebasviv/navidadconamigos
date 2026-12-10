import { act, render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import Snowflakes from './Snowflakes'

afterEach(() => {
  vi.unstubAllGlobals()
})

it('pauses offscreen snowflakes and disconnects the observer on unmount', () => {
  let onIntersection: IntersectionObserverCallback | undefined
  const observe = vi.fn()
  const disconnect = vi.fn()

  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: IntersectionObserverCallback) {
        onIntersection = callback
      }

      observe = observe
      disconnect = disconnect
    },
  )

  const { container, rerender, unmount } = render(<Snowflakes />)
  const layer = container.firstElementChild
  const firstStyle = layer?.firstElementChild?.getAttribute('style')

  expect(layer).toHaveAttribute('aria-hidden', 'true')
  expect(observe).toHaveBeenCalledWith(layer)

  act(() => {
    onIntersection?.(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    )
  })
  expect(layer).toHaveAttribute('data-active', 'true')

  rerender(<Snowflakes />)
  expect(layer?.firstElementChild).toHaveAttribute('style', firstStyle)

  act(() => {
    onIntersection?.(
      [{ isIntersecting: false } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    )
  })
  expect(layer).toHaveAttribute('data-active', 'false')

  unmount()
  expect(disconnect).toHaveBeenCalledOnce()
})

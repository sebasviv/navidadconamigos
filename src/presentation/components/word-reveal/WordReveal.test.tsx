import { act, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import WordReveal from './WordReveal'

const reducedMotion = vi.hoisted(() => ({ value: false }))

vi.mock('framer-motion', async (importOriginal) => ({
  ...(await importOriginal<typeof import('framer-motion')>()),
  useReducedMotion: () => reducedMotion.value,
}))

describe('WordReveal', () => {
  afterEach(() => {
    reducedMotion.value = false
    vi.unstubAllGlobals()
  })

  it('preserves whitespace, inline formatting and accessible links', () => {
    const { container } = render(
      <WordReveal as="blockquote" className="copy">
        {'¡Hola,  '}
        <strong>señor</strong>
        {'!\u00a0Visita '}
        <a href="#fiesta">la fiesta</a>.
      </WordReveal>,
    )

    const paragraph = container.querySelector('blockquote')
    expect(paragraph).toHaveClass('copy')
    expect(paragraph).toHaveTextContent('¡Hola, señor! Visita la fiesta.')
    expect(paragraph?.textContent).toBe('¡Hola,  señor!\u00a0Visita la fiesta.')
    expect(paragraph?.querySelector('strong')).toHaveTextContent('señor')
    expect(screen.getByRole('link', { name: 'la fiesta' })).toHaveAttribute(
      'href',
      '#fiesta',
    )
    expect(container.querySelector('[aria-hidden]')).toBeNull()
  })

  it('reveals words once on entering the viewport and caps long sequences', async () => {
    let callback: IntersectionObserverCallback | undefined
    let options: IntersectionObserverInit | undefined
    class MockIntersectionObserver {
      constructor(
        observerCallback: IntersectionObserverCallback,
        init: IntersectionObserverInit,
      ) {
        callback = observerCallback
        options = init
      }

      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)

    const text = Array.from({ length: 60 }, (_, index) => `palabra${index}`).join(' ')
    const { container } = render(<WordReveal text={text} viewportAmount={0.3} />)
    const paragraph = container.querySelector('p')!
    const words = within(paragraph).getAllByText(/palabra\d+/)
    expect(words).toHaveLength(60)
    expect(words[0]).toHaveStyle({ opacity: '0.15' })
    expect(options?.threshold).toBe(0.3)

    const rect = paragraph.getBoundingClientRect()
    const entry: IntersectionObserverEntry = {
      target: paragraph,
      isIntersecting: true,
      boundingClientRect: rect,
      intersectionRatio: 1,
      intersectionRect: rect,
      rootBounds: null,
      time: 0,
    }
    act(() => callback?.([entry], {} as IntersectionObserver))
    await waitFor(() => expect(words[59]).toHaveStyle({ opacity: '1' }), {
      timeout: 1750,
      interval: 20,
    })
    act(() =>
      callback?.([{ ...entry, isIntersecting: false }], {} as IntersectionObserver),
    )
    expect(words[0]).toHaveStyle({ opacity: '1' })
    expect(words[59]).toHaveStyle({ opacity: '1' })
  })

  it('shows complete content immediately with reduced motion', () => {
    reducedMotion.value = true
    const { container } = render(<WordReveal text="Texto completo." />)

    expect(container.querySelector('p')).toHaveTextContent('Texto completo.')
    expect(container.querySelector('span')).toBeNull()
  })
})

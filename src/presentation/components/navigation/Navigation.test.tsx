import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import Navigation from './Navigation'

describe('Navigation', () => {
  it('updates the active link as the reader moves through sections', async () => {
    let planTop = 500
    let lineupTop = 900
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        if (this.tagName === 'NAV') return new DOMRect(0, 0, 300, 50)
        if (this.id === 'hero') return new DOMRect(0, -500, 300, 500)
        if (this.id === 'plan') return new DOMRect(0, planTop, 300, 500)
        if (this.id === 'lineup') return new DOMRect(0, lineupTop, 300, 500)
        return new DOMRect(0, 1000, 300, 500)
      },
    )
    render(
      <>
        <Navigation hasEvent />
        <section id="hero" />
        <section id="plan" />
        <section id="lineup" />
        <section id="confirmation" />
      </>,
    )
    const nav = screen.getByRole('navigation')
    expect(within(nav).getByRole('link', { name: 'Inicio' })).toHaveAttribute(
      'aria-current',
      'location',
    )

    planTop = 60
    fireEvent.scroll(window)
    await waitFor(() =>
      expect(within(nav).getByRole('link', { name: 'El plan' })).toHaveAttribute(
        'aria-current',
        'location',
      ),
    )
    expect(within(nav).getByRole('link', { name: 'Inicio' })).not.toHaveAttribute(
      'aria-current',
    )

    lineupTop = 60
    planTop = -400
    fireEvent.scroll(window)
    await waitFor(() =>
      expect(within(nav).getByRole('link', { name: 'Line-up' })).toHaveAttribute(
        'aria-current',
        'location',
      ),
    )
    const lineupLink = within(nav).getByRole('link', { name: 'Line-up' })
    expect(lineupLink).toHaveAttribute('href', '#lineup')
    expect(lineupLink.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })
})

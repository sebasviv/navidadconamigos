import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { EVENT_CATALOG } from '../../../data/event-catalog'
import Hero from './Hero'

describe('Hero', () => {
  it('renders the birthday title, supplied portrait, and confirmation action', () => {
    render(
      <Hero
        event={EVENT_CATALOG.variants['1']}
        guestName="Daniel"
        shared={EVENT_CATALOG.shared}
      />,
    )

    expect(
      screen.getByRole('heading', {
        name: EVENT_CATALOG.variants['1'].title,
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading').querySelectorAll('[data-editorial-title] > span'),
    ).toHaveLength(3)
    expect(screen.getByText('Fest.')).toBeInTheDocument()
    expect(screen.getByText('Nueva década. Mismo desorden.')).toBeInTheDocument()
    expect(screen.getByText('ANDER FEST 2026')).toBeInTheDocument()
    expect(
      screen.getByRole('img', {
        name: 'Retrato de Anderson para su celebración de 30 años.',
      }),
    ).toBeInTheDocument()
    const confirmationLink = screen.getByRole('link', {
      name: 'Confirmar asistencia',
    })
    expect(confirmationLink).toHaveAttribute('href', '#confirmation')
    expect(confirmationLink.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByText('Invitación especial')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Ver ubicacion en google maps' }),
    ).toHaveAttribute('href', 'https://maps.app.goo.gl/V1CddHZeH9WDysRa6?g_st=iw')
    expect(screen.getByText('Para Daniel')).toBeInTheDocument()
    expect(screen.getByText(/de la medianoche/)).toBeInTheDocument()
  })

  it('renders the novena without using the birthday portrait', () => {
    render(
      <Hero
        event={EVENT_CATALOG.variants['2']}
        guestName={null}
        shared={EVENT_CATALOG.shared}
      />,
    )

    expect(screen.getByRole('heading', { name: 'NOVENA BAILABLE' })).toBeInTheDocument()
    expect(
      screen.getByRole('heading').querySelectorAll('[data-editorial-title] > span'),
    ).toHaveLength(2)
    expect(screen.queryByText('NAVIDEÑA')).not.toBeInTheDocument()
    expect(screen.getByText('Bailable.')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Novena bailable.' })).toBeInTheDocument()
    expect(document.querySelector('[data-cinematic-image]')).toBeInTheDocument()
    expect(
      document.querySelector('[data-cinematic-layer="secondary-frame"]'),
    ).toBeInTheDocument()
    expect(screen.getByText('TE ESPERAMOS')).toBeInTheDocument()
    expect(screen.queryByText('Invitación especial')).not.toBeInTheDocument()
  })

  it('shows the in-progress message at the event start time', () => {
    vi.spyOn(Date, 'now').mockReturnValue(
      Date.parse(EVENT_CATALOG.shared.schedule.startsAt),
    )

    render(
      <Hero
        event={EVENT_CATALOG.variants['1']}
        guestName={null}
        shared={EVENT_CATALOG.shared}
      />,
    )

    expect(screen.getByText('¡La fiesta ya empezó!')).toBeInTheDocument()
  })

  it('clears the countdown interval when unmounted', () => {
    const setIntervalSpy = vi.spyOn(window, 'setInterval')
    const clearIntervalSpy = vi.spyOn(window, 'clearInterval')
    const { unmount } = render(
      <Hero event={null} guestName={null} shared={EVENT_CATALOG.shared} />,
    )
    const intervalId = setIntervalSpy.mock.results[0]?.value

    unmount()

    expect(clearIntervalSpy).toHaveBeenCalledWith(intervalId)
  })

  it('offers direct access to Live Now before the event without marking it live', () => {
    vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-19T20:00:00-05:00'))
    render(
      <Hero
        event={EVENT_CATALOG.variants['1']}
        guestName={null}
        shared={EVENT_CATALOG.shared}
      />,
    )

    const link = screen.getByRole('link', {
      name: 'Sigue el evento en vivo',
    })
    expect(link).toHaveAttribute('href', '#live-now')
    expect(link).toHaveAttribute('data-live', 'false')
    expect(screen.queryByText('LIVE')).not.toBeInTheDocument()
  })

  it('marks the CTA live only while a set is active', () => {
    vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-20T14:40:00-05:00'))
    render(
      <Hero
        event={EVENT_CATALOG.variants['1']}
        guestName={null}
        shared={EVENT_CATALOG.shared}
      />,
    )

    expect(
      screen.getByRole('link', { name: /Sigue el evento en vivo/ }),
    ).toHaveAttribute('data-live', 'true')
    expect(screen.getByText('LIVE')).toBeInTheDocument()
  })

  it('changes the CTA to the finished lineup after the event', () => {
    vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-21T00:40:00-05:00'))
    render(
      <Hero
        event={EVENT_CATALOG.variants['1']}
        guestName={null}
        shared={EVENT_CATALOG.shared}
      />,
    )

    const link = screen.getByRole('link', { name: 'Revive el line-up' })
    expect(link).toHaveAttribute('href', '#lineup')
    expect(link).toHaveAttribute('data-live', 'false')
  })

  it('requests pending music reveals before smooth scrolling to Live Now', () => {
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0)
      return 1
    })
    const liveNow = document.createElement('section')
    liveNow.id = 'live-now'
    const scrollIntoView = vi.fn()
    liveNow.scrollIntoView = scrollIntoView
    document.body.append(liveNow)
    const revealListener = vi.fn()
    window.addEventListener('reveal-music-experience', revealListener)
    render(
      <Hero
        event={EVENT_CATALOG.variants['1']}
        guestName={null}
        shared={EVENT_CATALOG.shared}
      />,
    )

    fireEvent.click(screen.getByRole('link', { name: 'Sigue el evento en vivo' }))

    expect(revealListener).toHaveBeenCalledOnce()
    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'start',
    })
    window.removeEventListener('reveal-music-experience', revealListener)
    liveNow.remove()
  })
})

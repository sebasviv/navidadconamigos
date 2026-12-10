import { render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { EVENT_CATALOG } from '../../../../data/event-catalog'
import type { MusicSchedule } from '../../../../domain/entities/music-schedule'
import LiveNow from './LiveNow'

vi.mock('framer-motion', async (importOriginal) => ({
  ...(await importOriginal<typeof import('framer-motion')>()),
  useReducedMotion: () => true,
}))

const eventSchedule = EVENT_CATALOG.shared.schedule
const schedule = EVENT_CATALOG.shared.musicSchedule

function at(value: string): () => number {
  return () => Date.parse(value)
}

describe('LiveNow', () => {
  it('shows Coming Soon without an active NOW PLAYING indicator', () => {
    render(
      <LiveNow
        eventSchedule={eventSchedule}
        getNow={at('2026-12-18T20:00:00-05:00')}
        schedule={schedule}
      />,
    )

    const section = screen.getByRole('region', { name: 'Live Now' })
    expect(within(section).getByText('COMING SOON')).toBeInTheDocument()
    expect(
      within(section).getByText('¡La fiesta aún no ha comenzado!'),
    ).toBeInTheDocument()
    expect(within(section).getByText('IVAN')).toBeInTheDocument()
    expect(within(section).queryByText('NOW PLAYING')).not.toBeInTheDocument()
  })

  it('shows current progress and the next artist during a live set', () => {
    render(
      <LiveNow
        eventSchedule={eventSchedule}
        getNow={at('2026-12-19T15:00:00-05:00')}
        schedule={schedule}
      />,
    )

    const section = screen.getByRole('region', { name: 'Live Now' })
    expect(within(section).getByText('NOW PLAYING')).toBeInTheDocument()
    expect(
      within(section).getByRole('heading', { name: 'DANI BASS' }),
    ).toBeInTheDocument()
    expect(within(section).getByText('UP NEXT')).toBeInTheDocument()
    expect(within(section).getByText('OVI B2B LUQUE')).toBeInTheDocument()
    expect(
      within(section).getByRole('progressbar', {
        name: 'Progreso de la presentación',
      }),
    ).toHaveAttribute('aria-valuenow', '67')
    expect(within(section).getByText('Quedan 20 min 00 s')).toBeInTheDocument()
  })

  it('marks WAYNE as the final scheduled presentation', () => {
    render(
      <LiveNow
        eventSchedule={eventSchedule}
        getNow={at('2026-12-20T00:20:00-05:00')}
        schedule={schedule}
      />,
    )

    const section = screen.getByRole('region', { name: 'Live Now' })
    expect(within(section).getByRole('heading', { name: 'WAYNE' })).toBeInTheDocument()
    expect(within(section).getByText('SPECIAL CLOSING SET')).toBeInTheDocument()
    expect(
      within(section).getByText('Esta es la última presentación musical programada.'),
    ).toBeInTheDocument()
    expect(within(section).queryByText('UP NEXT')).not.toBeInTheDocument()
  })

  it('shows a break without inventing an active DJ', () => {
    const gapSchedule = {
      ...schedule,
      sets: [
        schedule.sets[0]!,
        schedule.sets[1]!,
        {
          ...schedule.sets[2]!,
          startAt: '2026-12-19T12:00:00-05:00',
          endAt: '2026-12-19T13:00:00-05:00',
        },
      ],
    } satisfies MusicSchedule

    render(
      <LiveNow
        eventSchedule={eventSchedule}
        getNow={at('2026-12-19T11:30:00-05:00')}
        schedule={gapSchedule}
      />,
    )

    const section = screen.getByRole('region', { name: 'Live Now' })
    expect(within(section).getByText('ON A BREAK')).toBeInTheDocument()
    expect(
      within(section).getByText('En este momento no hay un DJ programado.'),
    ).toBeInTheDocument()
    expect(within(section).getByText('RICHARD NEEL')).toBeInTheDocument()
    expect(within(section).queryByText('NOW PLAYING')).not.toBeInTheDocument()
  })

  it('shows the final thank-you at WAYNE’s exact end time', () => {
    render(
      <LiveNow
        eventSchedule={eventSchedule}
        getNow={at('2026-12-20T00:40:00-05:00')}
        schedule={schedule}
      />,
    )

    const section = screen.getByRole('region', { name: 'Live Now' })
    expect(within(section).getByText("THAT'S A WRAP!")).toBeInTheDocument()
    expect(
      within(section).getByText('¡Gracias por bailar con nosotros!'),
    ).toBeInTheDocument()
    expect(within(section).queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('keeps the schedule-information disclaimer visible in every state', () => {
    render(
      <LiveNow
        eventSchedule={eventSchedule}
        getNow={at('2026-12-19T19:30:00-05:00')}
        schedule={schedule}
      />,
    )

    expect(
      screen.getByText(
        'Información basada en la programación del evento. Los horarios pueden estar sujetos a cambios.',
      ),
    ).toBeInTheDocument()
  })
})

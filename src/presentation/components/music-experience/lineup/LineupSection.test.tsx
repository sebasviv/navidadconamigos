import { render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EVENT_CATALOG } from '../../../../data/event-catalog'
import LineupSection from './LineupSection'

const reducedMotion = vi.hoisted(() => ({ value: true }))

vi.mock('framer-motion', async (importOriginal) => ({
  ...(await importOriginal<typeof import('framer-motion')>()),
  useReducedMotion: () => reducedMotion.value,
}))

describe('LineupSection', () => {
  beforeEach(() => {
    reducedMotion.value = true
  })

  it('renders the official copy, dynamic metrics, and chronological sets', () => {
    render(<LineupSection schedule={EVENT_CATALOG.shared.musicSchedule} />)

    const lineup = screen.getByRole('region', { name: 'Line-up' })
    expect(within(lineup).getByText('THE SOUND OF CHRISTMAS')).toBeInTheDocument()
    expect(
      within(lineup).getByText('La Navidad tiene su propio ritmo.'),
    ).toBeInTheDocument()
    expect(
      within(lineup).getByText(/13 sets, diferentes sonidos y una sola pista/u),
    ).toBeInTheDocument()

    const metrics = within(lineup).getByRole('list', {
      name: 'Resumen del line-up',
    })
    expect(metrics).toHaveTextContent('13DJ SETS')
    expect(metrics).toHaveTextContent('17ARTISTAS')
    expect(metrics).toHaveTextContent('1DANCEFLOOR')

    const timetable = within(lineup).getByRole('list', {
      name: 'Programación oficial de DJs',
    })
    const rows = within(timetable).getAllByRole('listitem')
    expect(rows).toHaveLength(13)
    expect(rows.map((row) => row.textContent)).toEqual(
      EVENT_CATALOG.shared.musicSchedule.sets.map((set) =>
        expect.stringContaining(set.artistName),
      ),
    )
    expect(within(timetable).getAllByText('B2B')).toHaveLength(4)
    const wayne = within(timetable).getByText('WAYNE').closest('li')
    expect(wayne).not.toBeNull()
    expect(within(wayne!).getByText('23:00')).toBeInTheDocument()
    expect(within(wayne!).getByText('00:40')).toBeInTheDocument()
    expect(within(wayne!).getByText('DOM 20 DIC')).toBeInTheDocument()
  })

  it('applies completed and live states to the matching timeline rows', () => {
    render(
      <LineupSection
        completedSetIds={new Set(['ivan-dj-0900'])}
        currentSetId="dci-dj-1000"
        schedule={EVENT_CATALOG.shared.musicSchedule}
      />,
    )

    const timetable = screen.getByRole('list', {
      name: 'Programación oficial de DJs',
    })
    const rows = within(timetable).getAllByRole('listitem')

    expect(rows[0]).toHaveAttribute('data-status', 'completed')
    expect(rows[1]).toHaveAttribute('data-status', 'live')
    expect(within(rows[0]!).getByText('Finalizado')).toBeInTheDocument()
    expect(within(rows[1]!).getByText('En vivo')).toBeInTheDocument()
  })

  it('notifies immediately when the timetable is revealed with reduced motion', async () => {
    const onLastRowAnimationComplete = vi.fn()
    render(
      <LineupSection
        onLastRowAnimationComplete={onLastRowAnimationComplete}
        schedule={EVENT_CATALOG.shared.musicSchedule}
      />,
    )

    await waitFor(() => expect(onLastRowAnimationComplete).toHaveBeenCalledOnce())
    expect(
      screen.getByRole('article', { name: 'Special Closing Set de WAYNE' }),
    ).toHaveAttribute('data-revealed', 'true')
  })

  it('reserves the closing block until WAYNE finishes animating and reads it from data', () => {
    reducedMotion.value = false
    const { rerender } = render(
      <LineupSection schedule={EVENT_CATALOG.shared.musicSchedule} />,
    )

    const closingSet = screen.getByRole('article', {
      name: 'Special Closing Set de WAYNE',
    })
    expect(closingSet).toHaveAttribute('data-revealed', 'false')

    rerender(
      <LineupSection
        forceRevealClosingSet
        schedule={EVENT_CATALOG.shared.musicSchedule}
      />,
    )

    expect(closingSet).toHaveAttribute('data-revealed', 'true')
    expect(
      within(closingSet).getByText('Una noche que termina por todo lo alto.'),
    ).toBeInTheDocument()
    expect(
      within(closingSet).getByText('Cierre especial · Fuegos pirotécnicos'),
    ).toBeInTheDocument()
    expect(within(closingSet).getByText('23:00 — 00:40')).toBeInTheDocument()
    expect(within(closingSet).getByText('19 — 20 DIC')).toBeInTheDocument()
  })
})

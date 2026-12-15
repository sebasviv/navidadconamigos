import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EVENT_CATALOG } from '../../../data/event-catalog'
import EventPlan from './EventPlan'

describe('EventPlan', () => {
  it('uses the selected event description and derives duration from its schedule', () => {
    render(
      <EventPlan event={EVENT_CATALOG.variants['1']} shared={EVENT_CATALOG.shared} />,
    )

    expect(
      screen.getByRole('region', { name: 'Una fiesta para recordar' }),
    ).toHaveTextContent(EVENT_CATALOG.variants['1'].description)
    expect(screen.getByText('15,7')).toBeInTheDocument()
    expect(screen.getByText('horas de celebración')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: '¡Trae algo para compartir!' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(EVENT_CATALOG.variants['1'].additionalInstruction),
    ).toBeInTheDocument()
  })

  it('highlights the sharing instruction in the novena summary', () => {
    render(
      <EventPlan event={EVENT_CATALOG.variants['2']} shared={EVENT_CATALOG.shared} />,
    )

    expect(
      screen.getByRole('heading', { name: '¡Trae algo para compartir!' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(EVENT_CATALOG.variants['2'].additionalInstruction),
    ).toBeInTheDocument()

    for (const tag of ['Buñuelos', 'Natilla', 'Vino', 'Galletas']) {
      expect(screen.getByText(tag).closest('button')).not.toBeInTheDocument()
      expect(screen.getByText(tag).closest('a')).not.toBeInTheDocument()
    }
  })
})

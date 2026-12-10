import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EVENT_CATALOG } from '../../../data/event-catalog'
import ChristmasFood from './ChristmasFood'

describe('ChristmasFood', () => {
  it('renders the supplied food image and Event 2 instruction', () => {
    render(
      <ChristmasFood
        instruction={EVENT_CATALOG.variants['2'].additionalInstruction ?? ''}
      />,
    )

    expect(
      screen.getByRole('heading', { name: 'TRAE UN PEDACITO DE NAVIDAD' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(EVENT_CATALOG.variants['2'].additionalInstruction ?? ''),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: 'Comida navideña para compartir.' }),
    ).toBeInTheDocument()
  })
})

import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EVENT_CATALOG } from '../../../data/event-catalog'
import DressCode from './DressCode'

describe('DressCode', () => {
  it('shows the shared dress code and the supplied outfit references', () => {
    render(<DressCode dressCode={EVENT_CATALOG.shared.dressCode} />)

    expect(screen.getByText('Tu mejor outfit navideño.')).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: 'Referencia de outfit navideño para mujer.' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: 'Referencia de outfit navideño para hombre.' }),
    ).toBeInTheDocument()
  })
})

import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import ColombianBBQ from './ColombianBBQ'

describe('ColombianBBQ', () => {
  it('shows the supplied barbecue photo without adding menu claims', () => {
    render(<ColombianBBQ />)

    expect(
      screen.getByRole('heading', { name: 'Asado a lo colombiano' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Asado colombiano.' })).toBeInTheDocument()
    expect(screen.queryByText(/menú|plato|porción/i)).not.toBeInTheDocument()
  })
})

import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import ColombianBBQ from './ColombianBBQ'

describe('ColombianBBQ', () => {
  it('shows the barbecue photo and its per-person plate price', () => {
    render(<ColombianBBQ />)

    expect(
      screen.getByRole('heading', { name: 'Asado a lo colombiano' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Asado colombiano.' })).toBeInTheDocument()
    expect(screen.getByText('Valor del plato')).toBeInTheDocument()
    expect(screen.getByText('Por persona')).toBeInTheDocument()
    expect(screen.getByText('$38.000')).toBeInTheDocument()
  })
})

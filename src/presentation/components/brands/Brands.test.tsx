import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BRANDS } from '../../../data/experience-content'
import Brands from './Brands'

describe('Brands', () => {
  it('applies the cropped logo framing in both brand views', () => {
    render(<Brands />)

    expect(screen.getByRole('img', { name: 'Logotipo de Aira' })).toHaveStyle({
      aspectRatio: '2.6',
      objectFit: 'cover',
    })

    fireEvent.click(screen.getByRole('button', { name: 'Ver todas' }))

    expect(screen.getByRole('img', { name: 'Logotipo de Aira' })).toHaveStyle({
      aspectRatio: '2.6',
      objectFit: 'cover',
    })
  })

  it('adds a light background only to brands with dark logos', () => {
    render(<Brands />)

    for (const brand of BRANDS) {
      const image = screen.getByRole('img', { name: `Logotipo de ${brand.name}` })
      expect(image.parentElement?.className.includes('lightBackground')).toBe(
        Boolean(brand.lightBackground),
      )
    }
  })

  it('shows all brands in a grid and returns to the marquee', () => {
    render(<Brands />)

    const button = screen.getByRole('button', { name: 'Ver todas' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    const grid = document.getElementById('brands-grid')!
    expect(grid).not.toBeVisible()

    fireEvent.click(button)

    expect(button).toHaveAccessibleName('Ver menos')
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(grid).toBeVisible()
    expect(within(grid).getAllByRole('img')).toHaveLength(BRANDS.length)
    for (const brand of BRANDS) {
      expect(within(grid).getByRole('img', { name: `Logotipo de ${brand.name}` }))
        .toHaveAttribute('src', brand.logo)
    }

    fireEvent.click(button)
    expect(button).toHaveAccessibleName('Ver todas')
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(grid).not.toBeVisible()
    expect(screen.getAllByRole('img')).toHaveLength(BRANDS.length)
  })
})

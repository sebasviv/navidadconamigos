import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ROOFTOP_PHOTOS } from '../../../data/experience-content'
import VenueGallery from './VenueGallery'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('VenueGallery', () => {
  it('starts with muted autoplay and switches between every photo and the video', () => {
    render(<VenueGallery />)

    const video = screen.getByLabelText('Video del rooftop')
    expect(video).toHaveAttribute('autoplay')
    expect(video).toHaveProperty('muted', true)

    for (const photo of ROOFTOP_PHOTOS) {
      const button = screen.getByRole('button', { name: `Ver foto: ${photo.alt}` })
      fireEvent.click(button)
      expect(button).toHaveAttribute('aria-pressed', 'true')
      expect(screen.getByRole('img', { name: photo.alt })).toHaveAttribute(
        'src',
        photo.src,
      )
      expect(screen.queryByLabelText('Video del rooftop')).not.toBeInTheDocument()
    }

    fireEvent.click(screen.getByRole('button', { name: 'Ver video del rooftop' }))
    expect(screen.getByLabelText('Video del rooftop')).toHaveAttribute('autoplay')
  })

  it('does not autoplay when reduced motion is preferred', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockReturnValue({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    )

    render(<VenueGallery />)

    expect(screen.getByLabelText('Video del rooftop')).not.toHaveAttribute('autoplay')
  })
})

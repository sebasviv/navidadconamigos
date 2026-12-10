import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ROOFTOP_PHOTOS } from '../../../data/experience-content'
import VenueGallery from './VenueGallery'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('VenueGallery', () => {
  it('plays the muted video when it enters the viewport and switches gallery content', () => {
    let handleIntersection: IntersectionObserverCallback | undefined
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: IntersectionObserverCallback) {
          handleIntersection = callback
        }

        observe() {}
        unobserve() {}
        disconnect() {}
      },
    )

    render(<VenueGallery />)

    const video = screen.getByLabelText('Video del rooftop') as HTMLVideoElement
    const play = vi.spyOn(video, 'play').mockResolvedValue()
    const pause = vi.spyOn(video, 'pause').mockImplementation(() => undefined)

    expect(video).not.toHaveAttribute('autoplay')
    expect(video).toHaveProperty('muted', true)
    expect(play).not.toHaveBeenCalled()

    handleIntersection?.(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    )
    expect(play).toHaveBeenCalledOnce()

    handleIntersection?.(
      [{ isIntersecting: false } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    )
    expect(pause).toHaveBeenCalledOnce()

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
    expect(screen.getByLabelText('Video del rooftop')).not.toHaveAttribute('autoplay')
  })

  it('does not autoplay when reduced motion is preferred and the video is visible', () => {
    let handleIntersection: IntersectionObserverCallback | undefined
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: IntersectionObserverCallback) {
          handleIntersection = callback
        }

        observe() {}
        unobserve() {}
        disconnect() {}
      },
    )
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockReturnValue({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    )

    render(<VenueGallery />)

    const video = screen.getByLabelText('Video del rooftop') as HTMLVideoElement
    const play = vi.spyOn(video, 'play').mockResolvedValue()
    const pause = vi.spyOn(video, 'pause').mockImplementation(() => undefined)

    handleIntersection?.(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    )

    expect(play).not.toHaveBeenCalled()
    expect(pause).toHaveBeenCalledOnce()
  })
})

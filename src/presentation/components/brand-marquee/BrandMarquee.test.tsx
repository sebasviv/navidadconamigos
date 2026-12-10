import { render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import BrandMarquee from './BrandMarquee'

const items = [
  { name: 'Primera', logo: '/first.png', url: 'https://example.com' },
  { name: 'Segunda', logo: '/second.png' },
]

describe('BrandMarquee', () => {
  it('duplicates short sequences without exposing duplicated links or logos', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        return { width: this.tagName === 'UL' ? 100 : 350 } as DOMRect
      },
    )

    const { container } = render(<BrandMarquee items={items} />)

    expect(container.querySelectorAll('ul')).toHaveLength(5)
    expect(screen.getAllByRole('img')).toHaveLength(2)
    expect(screen.getAllByRole('link')).toHaveLength(1)
    const copies = container.querySelectorAll('ul[aria-hidden="true"]')
    expect(copies).toHaveLength(4)
    for (const copy of copies) {
      expect(
        within(copy as HTMLElement).getByRole('link', { hidden: true }),
      ).toHaveAttribute('tabindex', '-1')
    }

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('renders a single static sequence when reduced motion is requested', () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))

    const { container } = render(<BrandMarquee items={items} />)

    expect(container.querySelectorAll('ul')).toHaveLength(1)
    expect(screen.getAllByRole('img')).toHaveLength(2)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    vi.unstubAllGlobals()
  })
})

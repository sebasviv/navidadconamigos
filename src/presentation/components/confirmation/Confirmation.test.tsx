import { render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { EVENT_CATALOG } from '../../../data/event-catalog'
import Confirmation from './Confirmation'

vi.mock('framer-motion', async (importOriginal) => ({
  ...(await importOriginal<typeof import('framer-motion')>()),
  useReducedMotion: () => true,
}))

describe('Confirmation', () => {
  it('shows the access information immediately with reduced motion', () => {
    render(
      <Confirmation event={null} invitedName={null} shared={EVENT_CATALOG.shared} />,
    )

    const section = screen.getByRole('region', { name: 'Celebremos juntos' })
    for (const card of within(section).getAllByRole('listitem')) {
      expect(card.style.opacity).toBe('')
      expect(card.style.transform).toBe('')
    }
    const note = within(section).getByText(EVENT_CATALOG.shared.entry.note)
    expect(note.querySelector('span')).toBeNull()
  })

  it('shows decorative icons in the action links without the new-tab notice', () => {
    render(
      <Confirmation
        event={EVENT_CATALOG.variants['1']}
        invitedName="Anderson Mendez"
        shared={EVENT_CATALOG.shared}
      />,
    )

    for (const name of ['Abrir grupo de WhatsApp', 'Agregar a Google Calendar']) {
      const link = screen.getByRole('link', { name })
      expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
      expect(link).toHaveAttribute('target', '_blank')
    }
    expect(screen.queryByText('Los enlaces se abren en una pestaña nueva.')).toBeNull()
  })
})

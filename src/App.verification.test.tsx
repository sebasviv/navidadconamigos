import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from './App'

describe('verification route', () => {
  afterEach(() => {
    window.history.replaceState({}, '', '/')
  })

  it('loads only the verification module and adds route-specific robots metadata', async () => {
    window.history.replaceState({}, '', '/verification')

    render(<App />)

    expect(
      await screen.findByRole('heading', { name: 'Guest Verification' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'NOVENA BAILABLE' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Música de la invitación')).not.toBeInTheDocument()
    expect(document.querySelector('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex, nofollow',
    )
  })
})

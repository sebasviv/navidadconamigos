import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import PersonalizedInvitation from './PersonalizedInvitation'

describe('PersonalizedInvitation', () => {
  it('renders the guest name as text', () => {
    render(<PersonalizedInvitation guestName="<img src=x>" />)

    expect(screen.getByRole('heading', { name: '<img src=x>' })).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('uses generic copy when the guest name is missing', () => {
    render(<PersonalizedInvitation guestName={null} />)

    expect(screen.getByText('TE ESPERAMOS')).toBeInTheDocument()
    expect(
      screen.getByText('Una celebración especial para compartir entre amigos.'),
    ).toBeInTheDocument()
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { RsvpRegistration } from '../domain/entities/rsvp'
import { registerRsvp } from './rsvp-service'

const payload: RsvpRegistration = {
  action: 'register',
  firstName: 'Sebastian',
  lastName: 'Viveros',
  documentNumber: '12345678',
  eventId: 2,
  invitedName: 'Sebastian Viveros',
}

describe('registerRsvp', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_RSVP_API_URL', 'https://example.test/rsvp')
  })

  it('sends a simple POST request and returns a valid response', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          code: 'REGISTRATION_SUCCESS',
          id: 1,
          accessToken: '9c8a5e1b-18a4-4f0e-a6d4-7f58ca3d9f2b',
          firstName: 'Sebastian',
          lastName: 'Viveros',
          eventId: 2,
          eventName: 'Novena Bailable',
          message: 'Tu asistencia ha sido confirmada correctamente',
        }),
        { status: 200 },
      ),
    )

    await expect(registerRsvp(payload)).resolves.toMatchObject({
      success: true,
      id: 1,
    })

    expect(fetchMock).toHaveBeenCalledWith('https://example.test/rsvp', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(payload),
      redirect: 'follow',
    })
  })

  it('uses the verification action without changing the CORS request shape', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          code: 'VALID_ACCESS',
          guest: {
            id: 1,
            firstName: 'Sebastian',
            lastName: 'Viveros',
            eventId: 2,
            eventName: 'Novena Bailable',
            checkedIn: false,
          },
        }),
        { status: 200 },
      ),
    )

    const { verifyAccess } = await import('./rsvp-service')
    await verifyAccess('9c8a5e1b-18a4-4f0e-a6d4-7f58ca3d9f2b')

    expect(fetchMock).toHaveBeenCalledWith('https://example.test/rsvp', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({
        action: 'verify',
        accessToken: '9c8a5e1b-18a4-4f0e-a6d4-7f58ca3d9f2b',
      }),
      redirect: 'follow',
    })
  })

  it('accepts a recovered registration response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          code: 'REGISTRATION_ALREADY_EXISTS',
          id: 28,
          accessToken: '9c8a5e1b-18a4-4f0e-a6d4-7f58ca3d9f2b',
          firstName: 'Sebastian',
          lastName: 'Viveros',
          eventId: 2,
          eventName: 'Novena Bailable',
          checkedIn: false,
          message: 'Ya has registrado tus datos',
        }),
        { status: 200 },
      ),
    )

    await expect(registerRsvp(payload)).resolves.toMatchObject({
      success: true,
      code: 'REGISTRATION_ALREADY_EXISTS',
      checkedIn: false,
    })
  })

  it('reports missing configuration without sending a request', async () => {
    vi.stubEnv('VITE_RSVP_API_URL', '')
    const fetchMock = vi.spyOn(globalThis, 'fetch')

    await expect(registerRsvp(payload)).rejects.toMatchObject({
      kind: 'configuration',
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('does not turn an unreadable response into a successful registration', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('not-json', { status: 200 }),
    )

    await expect(registerRsvp(payload)).rejects.toEqual(
      expect.objectContaining({ kind: 'invalid-response' }),
    )
  })

  it('reports connection failures explicitly', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('offline'))

    await expect(registerRsvp(payload)).rejects.toMatchObject({
      kind: 'network',
    })
  })
})

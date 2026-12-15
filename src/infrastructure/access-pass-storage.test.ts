import { beforeEach, describe, expect, it } from 'vitest'
import type { DigitalAccessPass } from '../domain/entities/rsvp'
import { loadAccessPass, removeAccessPass, saveAccessPass } from './access-pass-storage'

const accessPass: DigitalAccessPass = {
  id: 28,
  firstName: 'Sebastian',
  lastName: 'Viveros',
  eventId: 2,
  eventName: 'Novena Bailable',
  accessToken: '9c8a5e1b-18a4-4f0e-a6d4-7f58ca3d9f2b',
}

describe('access pass storage', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('stores only the pass fields and restores the same invitation', () => {
    const invitation = { eventId: '2' as const, invitedName: 'Sebastián Viveros' }

    expect(saveAccessPass(invitation, accessPass)).toBe(true)
    expect(loadAccessPass(invitation)).toEqual(accessPass)
    expect(window.localStorage.length).toBe(1)
    expect(
      JSON.parse(window.localStorage.getItem(window.localStorage.key(0) ?? '') ?? ''),
    ).toEqual(accessPass)
  })

  it('does not expose a pass after changing the invitation', () => {
    saveAccessPass({ eventId: '2', invitedName: 'Sebastian Viveros' }, accessPass)

    expect(loadAccessPass({ eventId: '2', invitedName: 'Otra Persona' })).toBeNull()
    expect(
      loadAccessPass({ eventId: '1', invitedName: 'Sebastian Viveros' }),
    ).toBeNull()
  })

  it('rejects an event mismatch instead of persisting the wrong invitation', () => {
    expect(
      saveAccessPass({ eventId: '1', invitedName: 'Sebastian Viveros' }, accessPass),
    ).toBe(false)
    expect(window.localStorage.length).toBe(0)
  })

  it('removes only the pass associated with the supplied invitation', () => {
    const invitation = {
      eventId: '2' as const,
      invitedName: 'Sebastian Viveros',
    }
    saveAccessPass(invitation, accessPass)

    removeAccessPass(invitation)

    expect(loadAccessPass(invitation)).toBeNull()
  })
})

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import type { RsvpRegistration } from '../../src/domain/entities/rsvp'
import {
  buildRsvpRegistration,
  matchesInvitation,
} from '../../src/domain/usecases/rsvp-validation'

const script = readFileSync(resolve('scripts/google-apps-script/Code.gs'), 'utf8')
const validateBackend: (payload: unknown) => {
  code?: string
  registration?: { eventId: number; firstName: string; lastName: string }
} = runInNewContext(`${script}\ngetValidRegistration`)

describe('RSVP frontend and Apps Script contract', () => {
  it.each([
    ['Sebastian', 'Sebastián', 'García', true],
    ['Juan Pablo García Méndez', 'Juan Pablo', 'García Méndez', true],
    ['Sebastian Viveros', 'Sebastian', 'García', false],
    ['Pena', 'Peña', 'García', false],
  ])('validates para=%s consistently', (invitedName, firstName, lastName, valid) => {
    const values = { firstName, lastName, documentNumber: '0012345678' }
    const invitation = { eventId: '2' as const, invitedName }
    const payload: RsvpRegistration = buildRsvpRegistration(values, invitation)
    const result = validateBackend(JSON.parse(JSON.stringify(payload)))

    expect(matchesInvitation(values, invitation)).toBe(valid)
    if (valid) {
      expect(result.registration).toMatchObject({ eventId: 2, firstName, lastName })
    } else {
      expect(result.code).toBe('INVITATION_MISMATCH')
    }
  })

  it('rejects missing para and a missing form surname on the backend', () => {
    const payload = {
      firstName: 'Sebastian',
      lastName: 'Viveros',
      documentNumber: '12345678',
      eventId: 2,
      invitedName: 'Sebastian',
    }

    expect(validateBackend({ ...payload, invitedName: '' }).code).toBe(
      'VALIDATION_ERROR',
    )
    expect(validateBackend({ ...payload, lastName: '' }).code).toBe('VALIDATION_ERROR')
  })
})

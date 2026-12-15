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
const validateBackend = runInNewContext(`${script}\ngetValidRegistration`) as (
  payload: unknown,
) => {
  code?: string
  registration?: { eventId: number; firstName: string; lastName: string }
}

type SheetRow = Array<string | number | boolean | Date>

interface HarnessOptions {
  enabled?: boolean
  tokens?: string[]
}

function createHarness(initialRows: SheetRow[], options: HarnessOptions = {}) {
  const rows = structuredClone(initialRows)
  const properties = new Map<string, string>([
    ['GOOGLE_SHEETS_ID', 'spreadsheet-id'],
    ['REGISTRATIONS_SHEET', 'Registrations'],
  ])
  if (options.enabled !== undefined) {
    properties.set('VERIFICATION_ENABLED', String(options.enabled))
  }

  const tokens = [...(options.tokens ?? [])]
  const lockState = {
    acquired: 0,
    released: 0,
  }
  let flushes = 0
  const cache = new Map<string, string>()

  const sheet = {
    getLastRow: () => rows.length + 1,
    getName: () => 'Registrations',
    getParent: () => ({ getName: () => 'Rooftop' }),
    getRange(row: number, column: number, rowCount: number, columnCount: number) {
      return {
        getValues: () => {
          const rangeRows: SheetRow[] = []
          for (let index = 0; index < rowCount; index += 1) {
            const sheetRow = rows[row + index - 2] ?? []
            rangeRows.push(sheetRow.slice(column - 1, column - 1 + columnCount))
          }
          return rangeRows
        },
        setNumberFormat() {
          return this
        },
        setValue(value: SheetRow[number]) {
          rows[row - 2] ??= []
          rows[row - 2][column - 1] = value
          return this
        },
        setValues(values: SheetRow[]) {
          values.forEach((valuesRow, rowOffset) => {
            const targetRow = row - 2 + rowOffset
            rows[targetRow] ??= []
            valuesRow.forEach((value, columnOffset) => {
              rows[targetRow][column - 1 + columnOffset] = value
            })
          })
          return this
        },
      }
    },
  }

  const sandbox = {
    console: { error: () => undefined, log: () => undefined },
    ContentService: {
      MimeType: { JSON: 'JSON' },
      createTextOutput(value: string) {
        return {
          setMimeType() {
            return { value }
          },
        }
      },
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (key: string) => properties.get(key) ?? null,
        setProperty: (key: string, value: string) => properties.set(key, value),
      }),
    },
    CacheService: {
      getScriptCache: () => ({
        get: (key: string) => cache.get(key) ?? null,
        put: (key: string, value: string) => cache.set(key, value),
      }),
    },
    SpreadsheetApp: {
      flush: () => {
        flushes += 1
      },
      openById: () => ({ getSheetByName: () => sheet }),
    },
    LockService: {
      getScriptLock: () => ({
        tryLock: () => {
          lockState.acquired += 1
          return true
        },
        releaseLock: () => {
          lockState.released += 1
        },
      }),
    },
    Utilities: {
      Charset: { UTF_8: 'UTF_8' },
      DigestAlgorithm: { SHA_256: 'SHA_256' },
      base64EncodeWebSafe: (value: number[]) =>
        Buffer.from(value).toString('base64url'),
      computeDigest: (_algorithm: string, value: string) =>
        Array.from(Buffer.from(value)).map((byte) => byte),
      getUuid: () => tokens.shift() ?? '77d4d4f1-68c2-4f9a-a7b0-9b2c8f6c3d41',
    },
  }

  const backend = runInNewContext(
    `${script}\n({ doPost, migrateExistingRegistrations })`,
    sandbox,
  ) as {
    doPost: (event: { postData: { contents: string } }) => { value: string }
    migrateExistingRegistrations: () => {
      processed: number
      tokensGenerated: number
      skipped: number
      errors: number
    }
  }

  const post = (payload: unknown) =>
    JSON.parse(
      backend.doPost({ postData: { contents: JSON.stringify(payload) } }).value,
    )

  return {
    flushes: () => flushes,
    lockState,
    post,
    rows,
    migrate: backend.migrateExistingRegistrations,
  }
}

const accessToken = '9c8a5e1b-18a4-4f0e-a6d4-7f58ca3d9f2b'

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
      action: 'register',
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

  it('registers a unique token without returning personal document data', () => {
    const harness = createHarness([], { tokens: [accessToken] })

    const response = harness.post({
      action: 'register',
      firstName: 'Sebastian',
      lastName: 'Viveros',
      documentNumber: '12345678',
      eventId: 2,
      invitedName: 'Sebastian',
    })

    expect(response).toMatchObject({
      success: true,
      code: 'REGISTRATION_SUCCESS',
      id: 1,
      accessToken,
      eventName: 'Novena Bailable',
    })
    expect(response).not.toHaveProperty('documentNumber')
    expect(harness.rows[0]).toEqual([
      1,
      'Sebastian',
      'Viveros',
      '12345678',
      2,
      'Novena Bailable',
      accessToken,
      false,
      '',
    ])
  })

  it('keeps missing action compatible with the original RSVP contract', () => {
    const harness = createHarness([], { tokens: [accessToken] })
    const response = harness.post({
      firstName: 'Sebastian',
      lastName: 'Viveros',
      documentNumber: '12345678',
      eventId: 2,
      invitedName: 'Sebastian',
    })

    expect(response.code).toBe('REGISTRATION_SUCCESS')
  })

  it('recovers an existing pass without changing its token, row or consecutive', () => {
    const harness = createHarness([
      [
        28,
        'Sebastian',
        'Viveros',
        '12345678',
        2,
        'Novena Bailable',
        accessToken,
        false,
        '',
      ],
    ])

    const response = harness.post({
      action: 'register',
      firstName: '  SEBASTIAN ',
      lastName: 'víveros',
      documentNumber: '12345678',
      eventId: 1,
      invitedName: 'Sebastian Viveros',
    })

    expect(response).toEqual({
      success: true,
      code: 'REGISTRATION_ALREADY_EXISTS',
      message: 'Ya has registrado tus datos',
      id: 28,
      firstName: 'Sebastian',
      lastName: 'Viveros',
      eventId: 2,
      eventName: 'Novena Bailable',
      accessToken,
      checkedIn: false,
    })
    expect(harness.rows).toHaveLength(1)
    expect(harness.rows[0][6]).toBe(accessToken)
    expect(harness.flushes()).toBe(0)
  })

  it('generates a missing token while recovering an existing registration', () => {
    const replacementToken = '0c6ef8d9-e812-4eb7-b1c0-5de9c7a4f22d'
    const harness = createHarness(
      [[7, 'Sebastian', 'Viveros', '12345678', 2, 'Novena Bailable', '', false, '']],
      { tokens: [replacementToken] },
    )

    const response = harness.post({
      action: 'register',
      firstName: 'Sebastian',
      lastName: 'Viveros',
      documentNumber: '12345678',
      eventId: 2,
      invitedName: 'Sebastian',
    })

    expect(response).toMatchObject({
      success: true,
      code: 'REGISTRATION_ALREADY_EXISTS',
      id: 7,
      accessToken: replacementToken,
    })
    expect(harness.rows).toHaveLength(1)
    expect(harness.rows[0][6]).toBe(replacementToken)
    expect(harness.flushes()).toBe(1)
  })

  it.each([
    ['wrong first name', 'Anderson', 'Viveros'],
    ['wrong last name', 'Sebastian', 'Mendez'],
  ])('does not reveal an existing record for %s', (_label, firstName, lastName) => {
    const harness = createHarness([
      [
        28,
        'Sebastian',
        'Viveros',
        '12345678',
        2,
        'Novena Bailable',
        accessToken,
        false,
        '',
      ],
    ])

    const response = harness.post({
      action: 'register',
      firstName,
      lastName,
      documentNumber: '12345678',
      eventId: 2,
      invitedName: firstName,
    })

    expect(response).toEqual({
      success: false,
      code: 'DUPLICATE_REGISTRATION',
      message:
        'El número de cédula ya está registrado. Verifica tu nombre y apellido o contacta con los organizadores.',
    })
  })

  it('returns a checked-in state without exposing the access token', () => {
    const checkedInAt = new Date('2026-12-21T01:30:00.000Z')
    const harness = createHarness([
      [
        28,
        'Sebastian',
        'Viveros',
        '12345678',
        2,
        'Novena Bailable',
        accessToken,
        true,
        checkedInAt,
      ],
    ])

    const response = harness.post({
      action: 'register',
      firstName: 'Sebastian',
      lastName: 'Viveros',
      documentNumber: '12345678',
      eventId: 2,
      invitedName: 'Sebastian',
    })

    expect(response).toEqual({
      success: true,
      code: 'GUEST_ALREADY_CHECKED_IN',
      message: 'Tu entrada ya fue utilizada',
      id: 28,
      firstName: 'Sebastian',
      lastName: 'Viveros',
      eventId: 2,
      eventName: 'Novena Bailable',
      checkedIn: true,
      checkedInAt: '2026-12-21T01:30:00.000Z',
    })
    expect(response).not.toHaveProperty('accessToken')
    expect(harness.rows[0][8]).toEqual(checkedInAt)
  })

  it('does not create a replacement registration for an incorrect document', () => {
    const harness = createHarness([
      [
        28,
        'Sebastian',
        'Viveros',
        '12345678',
        2,
        'Novena Bailable',
        accessToken,
        false,
        '',
      ],
    ])

    const response = harness.post({
      action: 'register',
      firstName: 'Sebastian',
      lastName: 'Viveros',
      documentNumber: '87654321',
      eventId: 2,
      invitedName: 'Sebastian',
    })

    expect(response).toEqual({
      success: false,
      code: 'REGISTRATION_MISMATCH',
      message:
        'No pudimos validar tus datos. Verifica la información ingresada o contacta con los organizadores.',
    })
    expect(harness.rows).toHaveLength(1)
    expect(harness.rows[0][0]).toBe(28)
  })

  it('limits repeated recovery attempts without exposing record details', () => {
    const harness = createHarness([
      [
        28,
        'Sebastian',
        'Viveros',
        '12345678',
        2,
        'Novena Bailable',
        accessToken,
        false,
        '',
      ],
    ])
    const payload = {
      action: 'register',
      firstName: 'Persona',
      lastName: 'Incorrecta',
      documentNumber: '12345678',
      eventId: 2,
      invitedName: 'Persona',
    }

    for (let attempt = 0; attempt < 8; attempt += 1) {
      expect(harness.post(payload).code).toBe('DUPLICATE_REGISTRATION')
    }
    expect(harness.post(payload).code).toBe('DUPLICATE_REGISTRATION')
  })

  it('blocks verification and check-in when the script property is disabled or absent', () => {
    const absentProperty = createHarness([])
    const disabled = createHarness([], { enabled: false })

    expect(absentProperty.post({ action: 'verify', accessToken }).code).toBe(
      'VERIFICATION_DISABLED',
    )
    expect(disabled.post({ action: 'checkIn', accessToken }).code).toBe(
      'VERIFICATION_DISABLED',
    )
  })

  it('verifies without mutating and permits check-in only once', () => {
    const harness = createHarness(
      [
        [
          28,
          'Sebastian',
          'Viveros',
          '12345678',
          2,
          'Novena Bailable',
          accessToken,
          false,
          '',
        ],
      ],
      { enabled: true },
    )

    expect(harness.post({ action: 'verify', accessToken })).toMatchObject({
      success: true,
      code: 'VALID_ACCESS',
      guest: { id: 28, checkedIn: false },
    })
    expect(harness.rows[0][7]).toBe(false)

    const firstCheckIn = harness.post({ action: 'checkIn', accessToken })
    const secondCheckIn = harness.post({ action: 'checkIn', accessToken })

    expect(firstCheckIn.code).toBe('CHECK_IN_SUCCESS')
    expect(firstCheckIn.checkedInAt).toEqual(expect.any(String))
    expect(secondCheckIn.code).toBe('ALREADY_CHECKED_IN')
    expect(harness.rows[0][7]).toBe(true)
    expect(Number.isNaN(new Date(String(harness.rows[0][8])).getTime())).toBe(false)
    expect(harness.lockState.acquired).toBe(harness.lockState.released)
    expect(harness.flushes()).toBe(1)
  })

  it('returns no guest data for an invalid token and rejects unknown actions', () => {
    const harness = createHarness([], { enabled: true })

    expect(
      harness.post({
        action: 'verify',
        accessToken: '00000000-0000-4000-8000-000000000000',
      }),
    ).toEqual({
      success: false,
      code: 'INVALID_ACCESS',
      message: 'La entrada no es válida',
    })
    expect(harness.post({ action: 'list', accessToken }).code).toBe('VALIDATION_ERROR')
  })

  it('migrates missing tokens idempotently without changing prior check-ins', () => {
    const previousDate = new Date('2026-12-12T21:00:00.000Z')
    const harness = createHarness(
      [
        [1, 'Ana', 'Pérez', '12345678', 1, 'Anderson Fest', '', '', ''],
        [
          2,
          'Luis',
          'Gómez',
          '87654321',
          2,
          'Novena Bailable',
          accessToken,
          true,
          previousDate,
        ],
      ],
      { tokens: ['0c6ef8d9-e812-4eb7-b1c0-5de9c7a4f22d'] },
    )

    expect(harness.migrate()).toMatchObject({
      processed: 2,
      tokensGenerated: 1,
      errors: 0,
    })
    expect(harness.migrate()).toMatchObject({
      processed: 2,
      tokensGenerated: 0,
      errors: 0,
    })
    expect(harness.rows[0][6]).toBe('0c6ef8d9-e812-4eb7-b1c0-5de9c7a4f22d')
    expect(harness.rows[0][7]).toBe(false)
    expect(harness.rows[1][6]).toBe(accessToken)
    expect(harness.rows[1][7]).toBe(true)
    expect(harness.rows[1][8]).toEqual(previousDate)
  })
})

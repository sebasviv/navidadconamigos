import { describe, expect, it } from 'vitest'
import { parseAccessQr } from './parse-access-qr'

describe('parseAccessQr', () => {
  it('extracts and normalizes a Rooftop UUID token', () => {
    expect(parseAccessQr('ROOFTOP:9C8A5E1B-18A4-4F0E-A6D4-7F58CA3D9F2B')).toBe(
      '9c8a5e1b-18a4-4f0e-a6d4-7f58ca3d9f2b',
    )
  })

  it.each([
    '',
    'https://navidadconamigos.web.app/verification',
    'rooftop:9c8a5e1b-18a4-4f0e-a6d4-7f58ca3d9f2b',
    'ROOFTOP:not-a-token',
    'ROOFTOP: 9c8a5e1b-18a4-4f0e-a6d4-7f58ca3d9f2b',
    'ROOFTOP:9c8a5e1b-18a4-4f0e-a6d4-7f58ca3d9f2b-extra',
  ])('rejects an unknown QR payload %s', (value) => {
    expect(parseAccessQr(value)).toBeNull()
  })
})

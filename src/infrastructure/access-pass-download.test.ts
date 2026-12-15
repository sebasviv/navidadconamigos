import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { DigitalAccessPass } from '../domain/entities/rsvp'
import { downloadAccessPassImage } from './access-pass-download'

const accessPass: DigitalAccessPass = {
  id: 28,
  firstName: 'Sebastian',
  lastName: 'Viveros',
  eventId: 2,
  eventName: 'Novena Bailable',
  accessToken: '9c8a5e1b-18a4-4f0e-a6d4-7f58ca3d9f2b',
}

describe('download access pass image', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('renders and downloads a PNG without putting personal IDs in the filename', async () => {
    vi.useFakeTimers()
    const context = {
      beginPath: vi.fn(),
      drawImage: vi.fn(),
      fillRect: vi.fn(),
      fillText: vi.fn(),
      lineTo: vi.fn(),
      measureText: vi.fn(() => ({ width: 120 })),
      moveTo: vi.fn(),
      stroke: vi.fn(),
      strokeRect: vi.fn(),
      fillStyle: '',
      font: '',
      lineWidth: 0,
      strokeStyle: '',
      textAlign: 'start',
    }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
      () => context as unknown as CanvasRenderingContext2D,
    )
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => {
      callback(new Blob(['png'], { type: 'image/png' }))
    })
    const objectUrl = vi.fn(() => 'blob:access-pass')
    const revokeObjectUrl = vi.fn()
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: objectUrl,
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: revokeObjectUrl,
    })
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined)

    await downloadAccessPassImage(accessPass, document.createElement('canvas'))

    expect(context.drawImage).toHaveBeenCalledOnce()
    expect(context.fillText).toHaveBeenCalledWith(
      'Sebastian Viveros',
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
    )
    expect(objectUrl).toHaveBeenCalledOnce()
    expect(click).toHaveBeenCalledOnce()
    await vi.advanceTimersByTimeAsync(1000)
    expect(revokeObjectUrl).toHaveBeenCalledWith('blob:access-pass')
  })
})

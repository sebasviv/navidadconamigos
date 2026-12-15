import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { checkInAccess, verifyAccess } from '../../../infrastructure/rsvp-service'
import GuestVerification from './GuestVerification'

const scannerMocks = vi.hoisted(() => ({
  clear: vi.fn(),
  latestSuccess: null as ((decodedText: string) => void) | null,
  pause: vi.fn(),
  scanFile: vi.fn(),
  start: vi.fn(),
  stop: vi.fn(),
}))

vi.mock('html5-qrcode', () => ({
  Html5QrcodeSupportedFormats: { QR_CODE: 0 },
  Html5Qrcode: class {
    isScanning = false

    start(
      camera: unknown,
      configuration: unknown,
      success: (decodedText: string) => void,
    ) {
      this.isScanning = true
      return scannerMocks.start(camera, configuration, success)
    }

    stop() {
      this.isScanning = false
      return scannerMocks.stop()
    }

    pause() {
      return scannerMocks.pause()
    }

    scanFile(file: File, showImage?: boolean) {
      return scannerMocks.scanFile(file, showImage)
    }

    clear() {
      return scannerMocks.clear()
    }
  },
}))

vi.mock('../../../infrastructure/rsvp-service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../infrastructure/rsvp-service')>()),
  checkInAccess: vi.fn(),
  verifyAccess: vi.fn(),
}))

vi.mock('framer-motion', async (importOriginal) => ({
  ...(await importOriginal<typeof import('framer-motion')>()),
  useReducedMotion: () => true,
}))

const token = '9c8a5e1b-18a4-4f0e-a6d4-7f58ca3d9f2b'
const validGuest = {
  id: 28,
  firstName: 'Sebastian',
  lastName: 'Viveros',
  eventId: 2 as const,
  eventName: 'Novena Bailable',
  checkedIn: false,
}
const verifyMock = vi.mocked(verifyAccess)
const checkInMock = vi.mocked(checkInAccess)

function scanDecodedValue(value = `ROOFTOP:${token}`) {
  act(() => scannerMocks.latestSuccess?.(value))
}

describe('GuestVerification', () => {
  beforeEach(() => {
    verifyMock.mockReset()
    checkInMock.mockReset()
    scannerMocks.start
      .mockReset()
      .mockImplementation(
        (
          _camera: unknown,
          _configuration: unknown,
          success: (decodedText: string) => void,
        ) => {
          scannerMocks.latestSuccess = success
          return Promise.resolve(null)
        },
      )
    scannerMocks.stop.mockReset().mockResolvedValue(undefined)
    scannerMocks.pause.mockReset()
    scannerMocks.clear.mockReset()
    scannerMocks.scanFile.mockReset()
    scannerMocks.latestSuccess = null
  })

  it('requests the camera explicitly and requires manual check-in after verification', async () => {
    verifyMock.mockResolvedValue({
      success: true,
      code: 'VALID_ACCESS',
      guest: validGuest,
    })
    checkInMock.mockResolvedValue({
      success: true,
      code: 'CHECK_IN_SUCCESS',
      checkedInAt: '2026-12-21T01:30:00.000Z',
      message: 'Ingreso registrado correctamente',
    })
    render(<GuestVerification />)

    expect(scannerMocks.start).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Activar cámara' }))
    await waitFor(() => expect(screen.getByText(/Cámara activa/)).toBeInTheDocument())
    scanDecodedValue()

    expect(await screen.findByRole('heading', { name: 'Acceso válido' })).toBeVisible()
    expect(verifyMock).toHaveBeenCalledWith(token)
    expect(checkInMock).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar ingreso' }))

    expect(
      await screen.findByRole('heading', { name: 'Ingreso registrado' }),
    ).toBeVisible()
    expect(checkInMock).toHaveBeenCalledWith(token)
    expect(screen.getByText(/20\/12\/2026, 8:30 p/)).toBeInTheDocument()
  })

  it('rejects an unknown QR format without calling the backend', async () => {
    render(<GuestVerification />)
    fireEvent.click(screen.getByRole('button', { name: 'Activar cámara' }))
    await waitFor(() => expect(scannerMocks.latestSuccess).not.toBeNull())

    scanDecodedValue('https://example.test/not-an-access-pass')

    expect(
      await screen.findByRole('heading', { name: 'Entrada no válida' }),
    ).toBeInTheDocument()
    expect(verifyMock).not.toHaveBeenCalled()
    expect(checkInMock).not.toHaveBeenCalled()
  })

  it('cancels a valid verification without registering an entry', async () => {
    verifyMock.mockResolvedValue({
      success: true,
      code: 'VALID_ACCESS',
      guest: validGuest,
    })
    render(<GuestVerification />)
    fireEvent.click(screen.getByRole('button', { name: 'Activar cámara' }))
    await waitFor(() => expect(scannerMocks.latestSuccess).not.toBeNull())
    scanDecodedValue()
    await screen.findByRole('heading', { name: 'Acceso válido' })

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(
      await screen.findByRole('button', { name: 'Activar cámara' }),
    ).toBeInTheDocument()
    expect(checkInMock).not.toHaveBeenCalled()
  })

  it('shows an already-used pass without offering confirmation', async () => {
    verifyMock.mockResolvedValue({
      success: false,
      code: 'ALREADY_CHECKED_IN',
      message: 'Esta entrada ya fue utilizada',
      guest: {
        ...validGuest,
        checkedIn: true,
        checkedInAt: '2026-12-21T01:30:00.000Z',
      },
    })
    render(<GuestVerification />)
    fireEvent.click(screen.getByRole('button', { name: 'Activar cámara' }))
    await waitFor(() => expect(scannerMocks.latestSuccess).not.toBeNull())
    scanDecodedValue()

    expect(
      await screen.findByRole('heading', { name: 'Entrada ya utilizada' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Confirmar ingreso' }),
    ).not.toBeInTheDocument()
  })

  it('scans an uploaded image locally and verifies the decoded token', async () => {
    scannerMocks.scanFile.mockResolvedValue(`ROOFTOP:${token}`)
    verifyMock.mockResolvedValue({
      success: true,
      code: 'VALID_ACCESS',
      guest: validGuest,
    })
    render(<GuestVerification />)
    const file = new File(['qr'], 'entrada.png', { type: 'image/png' })

    fireEvent.change(screen.getByLabelText('Seleccionar imagen con código QR'), {
      target: { files: [file] },
    })

    await screen.findByRole('heading', { name: 'Acceso válido' })
    expect(scannerMocks.scanFile).toHaveBeenCalledWith(file, false)
    expect(verifyMock).toHaveBeenCalledWith(token)
    expect(scannerMocks.start).not.toHaveBeenCalled()
  })

  it('explains camera permission errors and still allows an image', async () => {
    scannerMocks.start.mockRejectedValue(
      new DOMException('Permission denied', 'NotAllowedError'),
    )
    render(<GuestVerification />)

    fireEvent.click(screen.getByRole('button', { name: 'Activar cámara' }))

    expect(
      await screen.findByRole('heading', { name: 'Problema con la cámara' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/Permiso de cámara denegado/)).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Cargar una imagen' }),
    ).toBeInTheDocument()
  })

  it('shows verification-disabled without allowing a check-in', async () => {
    verifyMock.mockResolvedValue({
      success: false,
      code: 'VERIFICATION_DISABLED',
      message: 'El sistema de verificación no está disponible',
    })
    render(<GuestVerification />)
    fireEvent.click(screen.getByRole('button', { name: 'Activar cámara' }))
    await waitFor(() => expect(scannerMocks.latestSuccess).not.toBeNull())
    scanDecodedValue()

    expect(
      await screen.findByRole('heading', { name: 'Verificación no disponible' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Confirmar ingreso' }),
    ).not.toBeInTheDocument()
  })

  it('does not claim success when the check-in request fails and can retry', async () => {
    verifyMock.mockResolvedValue({
      success: true,
      code: 'VALID_ACCESS',
      guest: validGuest,
    })
    checkInMock.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({
      success: true,
      code: 'CHECK_IN_SUCCESS',
      checkedInAt: '2026-12-21T01:30:00.000Z',
      message: 'Ingreso registrado correctamente',
    })
    render(<GuestVerification />)
    fireEvent.click(screen.getByRole('button', { name: 'Activar cámara' }))
    await waitFor(() => expect(scannerMocks.latestSuccess).not.toBeNull())
    scanDecodedValue()
    await screen.findByRole('heading', { name: 'Acceso válido' })

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar ingreso' }))
    expect(
      await screen.findByRole('heading', { name: 'Error de conexión' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Ingreso registrado' }),
    ).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(
      await screen.findByRole('heading', { name: 'Ingreso registrado' }),
    ).toBeInTheDocument()
    expect(checkInMock).toHaveBeenCalledTimes(2)
  })

  it('retries a network verification without claiming a check-in', async () => {
    verifyMock.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({
      success: true,
      code: 'VALID_ACCESS',
      guest: validGuest,
    })
    render(<GuestVerification />)
    fireEvent.click(screen.getByRole('button', { name: 'Activar cámara' }))
    await waitFor(() => expect(scannerMocks.latestSuccess).not.toBeNull())
    scanDecodedValue()

    expect(
      await screen.findByRole('heading', { name: 'Error de conexión' }),
    ).toBeInTheDocument()
    expect(checkInMock).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByRole('heading', { name: 'Acceso válido' })).toBeVisible()
    expect(verifyMock).toHaveBeenCalledTimes(2)
    expect(checkInMock).not.toHaveBeenCalled()
  })
})

import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { AccessResponse, VerifiedGuest } from '../../../domain/entities/rsvp'
import { parseAccessQr } from '../../../domain/usecases/parse-access-qr'
import {
  checkInAccess,
  RsvpServiceError,
  verifyAccess,
} from '../../../infrastructure/rsvp-service'

export type GuestVerificationStatus =
  | 'IDLE'
  | 'SCANNING'
  | 'PROCESSING'
  | 'VALID'
  | 'CHECK_IN_SUCCESS'
  | 'ALREADY_CHECKED_IN'
  | 'INVALID'
  | 'VERIFICATION_DISABLED'
  | 'NETWORK_ERROR'
  | 'CAMERA_ERROR'

type RetryOperation = 'verify' | 'checkIn'

interface VerificationState {
  readonly status: GuestVerificationStatus
  readonly guest: VerifiedGuest | null
  readonly checkedInAt: string
  readonly message: string
  readonly retryOperation: RetryOperation | null
}

const INITIAL_STATE: VerificationState = {
  status: 'IDLE',
  guest: null,
  checkedInAt: '',
  message: '',
  retryOperation: null,
}

function vibrate(pattern: number | number[]): void {
  if (typeof navigator.vibrate === 'function') navigator.vibrate(pattern)
}

function cameraErrorMessage(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError' || error.name === 'SecurityError') {
      return 'Permiso de cámara denegado. Actívalo en el navegador o carga una imagen.'
    }
    if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
      return 'No encontramos una cámara disponible. Puedes cargar una imagen.'
    }
    if (error.name === 'NotReadableError') {
      return 'La cámara está en uso por otra aplicación. Cierra esa aplicación o carga una imagen.'
    }
  }

  return 'No pudimos iniciar la cámara. Puedes cargar una imagen con el código QR.'
}

export function useGuestVerification(readerElementId: string) {
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const busyRef = useRef(false)
  const mountedRef = useRef(true)
  const currentTokenRef = useRef<string | null>(null)
  const lastDecodedRef = useRef('')
  const [state, setState] = useState<VerificationState>(INITIAL_STATE)

  const ensureScanner = useCallback(() => {
    if (scannerRef.current === null) {
      scannerRef.current = new Html5Qrcode(readerElementId, {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        verbose: false,
      })
    }
    return scannerRef.current
  }, [readerElementId])

  const stopCamera = useCallback(async () => {
    const scanner = scannerRef.current
    if (scanner === null || !scanner.isScanning) return

    await scanner.stop()
  }, [])

  const cleanupScanner = useCallback(async () => {
    const scanner = scannerRef.current
    if (scanner === null) return

    scannerRef.current = null
    try {
      if (scanner.isScanning) await scanner.stop()
    } catch {
      console.error('Unable to stop guest verification camera.')
    }
    try {
      scanner.clear()
    } catch {
      console.error('Unable to release guest verification scanner.')
    }
  }, [])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      void cleanupScanner()
    }
  }, [cleanupScanner])

  const applyVerificationResponse = useCallback((response: AccessResponse) => {
    if (response.code === 'VALID_ACCESS' && response.success && response.guest) {
      setState({
        status: 'VALID',
        guest: response.guest,
        checkedInAt: '',
        message: 'Acceso válido',
        retryOperation: null,
      })
      vibrate(80)
      return
    }

    if (response.code === 'ALREADY_CHECKED_IN' && response.guest) {
      setState({
        status: 'ALREADY_CHECKED_IN',
        guest: response.guest,
        checkedInAt: response.guest.checkedInAt ?? '',
        message: response.message ?? 'Esta entrada ya fue utilizada',
        retryOperation: null,
      })
      vibrate([60, 40, 60])
      return
    }

    if (response.code === 'VERIFICATION_DISABLED') {
      setState({
        status: 'VERIFICATION_DISABLED',
        guest: null,
        checkedInAt: '',
        message: response.message ?? 'El sistema de verificación no está disponible',
        retryOperation: null,
      })
      return
    }

    if (response.code === 'INVALID_ACCESS') {
      setState({
        status: 'INVALID',
        guest: null,
        checkedInAt: '',
        message: response.message ?? 'La entrada no es válida',
        retryOperation: null,
      })
      vibrate([100, 50, 100])
      return
    }

    setState({
      status: 'NETWORK_ERROR',
      guest: null,
      checkedInAt: '',
      message:
        response.message ?? 'No pudimos verificar la entrada. Inténtalo nuevamente.',
      retryOperation: 'verify',
    })
  }, [])

  const verifyToken = useCallback(
    async (accessToken: string) => {
      currentTokenRef.current = accessToken
      setState({
        status: 'PROCESSING',
        guest: null,
        checkedInAt: '',
        message: 'Verificando entrada...',
        retryOperation: null,
      })

      try {
        const response = await verifyAccess(accessToken)
        if (mountedRef.current) applyVerificationResponse(response)
      } catch (error) {
        if (!mountedRef.current) return
        setState({
          status: 'NETWORK_ERROR',
          guest: null,
          checkedInAt: '',
          message:
            error instanceof RsvpServiceError
              ? error.message
              : 'No pudimos verificar la entrada. Inténtalo nuevamente.',
          retryOperation: 'verify',
        })
      }
    },
    [applyVerificationResponse],
  )

  const processDecodedValue = useCallback(
    async (decodedText: string) => {
      if (busyRef.current || decodedText === lastDecodedRef.current) return

      busyRef.current = true
      lastDecodedRef.current = decodedText
      try {
        const scanner = scannerRef.current
        if (scanner?.isScanning) {
          scanner.pause(true)
          try {
            await scanner.stop()
          } catch {
            console.error('Unable to stop guest verification camera after a scan.')
          }
        }

        const accessToken = parseAccessQr(decodedText)
        if (accessToken === null) {
          setState({
            status: 'INVALID',
            guest: null,
            checkedInAt: '',
            message: 'El código QR no pertenece a una entrada válida.',
            retryOperation: null,
          })
          vibrate([100, 50, 100])
          return
        }

        await verifyToken(accessToken)
      } finally {
        busyRef.current = false
      }
    },
    [verifyToken],
  )

  const startCamera = useCallback(async () => {
    if (busyRef.current) return

    busyRef.current = true
    lastDecodedRef.current = ''
    setState({
      ...INITIAL_STATE,
      status: 'SCANNING',
      message: 'Activando cámara...',
    })

    try {
      const scanner = ensureScanner()
      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 8,
          qrbox: (width: number) => {
            const size = Math.min(width * 0.72, 320)
            return { width: size, height: size }
          },
          aspectRatio: 1,
        },
        (decodedText: string) => {
          void processDecodedValue(decodedText)
        },
        () => undefined,
      )
      if (!mountedRef.current) {
        await cleanupScanner()
        return
      }
      setState((current) =>
        current.status === 'SCANNING'
          ? { ...current, message: 'Cámara activa. Centra el código QR.' }
          : current,
      )
    } catch (error) {
      if (mountedRef.current) {
        setState({
          ...INITIAL_STATE,
          status: 'CAMERA_ERROR',
          message: cameraErrorMessage(error),
        })
      }
      await cleanupScanner()
    } finally {
      busyRef.current = false
    }
  }, [cleanupScanner, ensureScanner, processDecodedValue])

  const scanImage = useCallback(
    async (file: File) => {
      if (busyRef.current) return

      busyRef.current = true
      lastDecodedRef.current = ''
      try {
        await stopCamera()
        setState({
          ...INITIAL_STATE,
          status: 'PROCESSING',
          message: 'Analizando imagen...',
        })
        const decodedText = await ensureScanner().scanFile(file, false)
        busyRef.current = false
        await processDecodedValue(decodedText)
      } catch {
        if (mountedRef.current) {
          setState({
            ...INITIAL_STATE,
            status: 'INVALID',
            message: 'No pudimos encontrar un código QR válido en la imagen.',
          })
        }
      } finally {
        busyRef.current = false
      }
    },
    [ensureScanner, processDecodedValue, stopCamera],
  )

  const confirmCheckIn = useCallback(async () => {
    const accessToken = currentTokenRef.current
    if (busyRef.current || accessToken === null || state.guest === null) return

    busyRef.current = true
    setState((current) => ({
      ...current,
      status: 'PROCESSING',
      message: 'Registrando ingreso...',
      retryOperation: null,
    }))

    try {
      const response = await checkInAccess(accessToken)
      if (!mountedRef.current) return

      if (response.code === 'CHECK_IN_SUCCESS' && response.success) {
        setState((current) => ({
          status: 'CHECK_IN_SUCCESS',
          guest: current.guest,
          checkedInAt: response.checkedInAt ?? '',
          message: response.message ?? 'Ingreso registrado',
          retryOperation: null,
        }))
        vibrate([60, 40, 120])
        return
      }

      if (response.code === 'ALREADY_CHECKED_IN') {
        setState((current) => ({
          status: 'ALREADY_CHECKED_IN',
          guest: current.guest ? { ...current.guest, checkedIn: true } : null,
          checkedInAt: response.checkedInAt ?? '',
          message: response.message ?? 'Esta entrada ya fue utilizada',
          retryOperation: null,
        }))
        vibrate([60, 40, 60])
        return
      }

      if (response.code === 'VERIFICATION_DISABLED') {
        setState((current) => ({
          ...current,
          status: 'VERIFICATION_DISABLED',
          message: response.message ?? 'El sistema de verificación no está disponible',
        }))
        return
      }

      if (response.code === 'INVALID_ACCESS') {
        setState({
          ...INITIAL_STATE,
          status: 'INVALID',
          message: response.message ?? 'La entrada no es válida',
        })
        return
      }

      setState((current) => ({
        ...current,
        status: 'NETWORK_ERROR',
        message:
          response.message ??
          'No pudimos confirmar el ingreso. Reintenta; no se confirmó un nuevo ingreso.',
        retryOperation: 'checkIn',
      }))
    } catch (error) {
      if (!mountedRef.current) return
      setState((current) => ({
        ...current,
        status: 'NETWORK_ERROR',
        message:
          error instanceof RsvpServiceError
            ? error.message
            : 'No pudimos confirmar el ingreso. Reintenta; no se confirmó un nuevo ingreso.',
        retryOperation: 'checkIn',
      }))
    } finally {
      busyRef.current = false
    }
  }, [state.guest])

  const reset = useCallback(async () => {
    if (busyRef.current) return

    busyRef.current = true
    await cleanupScanner()
    currentTokenRef.current = null
    lastDecodedRef.current = ''
    if (mountedRef.current) setState(INITIAL_STATE)
    busyRef.current = false
  }, [cleanupScanner])

  const retry = useCallback(async () => {
    if (state.retryOperation === 'checkIn') {
      await confirmCheckIn()
      return
    }
    const accessToken = currentTokenRef.current
    if (accessToken !== null) {
      busyRef.current = true
      await verifyToken(accessToken)
      busyRef.current = false
    }
  }, [confirmCheckIn, state.retryOperation, verifyToken])

  return {
    ...state,
    busy: busyRef.current,
    confirmCheckIn,
    reset,
    retry,
    scanImage,
    startCamera,
  }
}

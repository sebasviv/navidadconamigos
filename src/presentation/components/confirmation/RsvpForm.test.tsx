import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { parseInvitationQuery } from '../../../core/parse-invitation-query'
import { EVENT_CATALOG } from '../../../data/event-catalog'
import {
  registerRsvp,
  RsvpServiceError,
  verifyAccess,
} from '../../../infrastructure/rsvp-service'
import { saveAccessPass } from '../../../infrastructure/access-pass-storage'
import Confirmation from './Confirmation'
import RsvpForm from './RsvpForm'

vi.mock('../../../infrastructure/rsvp-service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../infrastructure/rsvp-service')>()),
  registerRsvp: vi.fn(),
  verifyAccess: vi.fn(),
}))

vi.mock('framer-motion', async (importOriginal) => ({
  ...(await importOriginal<typeof import('framer-motion')>()),
  useReducedMotion: () => true,
}))

vi.mock('qrcode.react', async () => {
  const { forwardRef } = await import('react')
  return {
    QRCodeSVG: () => <svg aria-hidden="true" />,
    QRCodeCanvas: forwardRef<
      HTMLCanvasElement,
      { readonly value: string; readonly 'aria-label'?: string }
    >(({ value, 'aria-label': ariaLabel }, ref) => (
      <canvas aria-label={ariaLabel} data-qr-value={value} ref={ref} />
    )),
  }
})

const registerMock = vi.mocked(registerRsvp)
const verifyMock = vi.mocked(verifyAccess)

function renderValidInvitation() {
  return render(<RsvpForm eventId="2" invitedName="Sebastián Viveros" />)
}

function fillForm(documentNumber = '12345678') {
  fireEvent.change(screen.getByLabelText('Nombre'), {
    target: { value: '  SEBASTIAN ' },
  })
  fireEvent.change(screen.getByLabelText('Apellido'), {
    target: { value: 'VIVEROS' },
  })
  fireEvent.change(screen.getByLabelText('Número de cédula'), {
    target: { value: documentNumber },
  })
  fireEvent.click(screen.getByRole('checkbox'))
}

function completePrefilledForm() {
  fireEvent.change(screen.getByLabelText('Número de cédula'), {
    target: { value: '12345678' },
  })
  fireEvent.click(screen.getByRole('checkbox'))
}

describe('RsvpForm', () => {
  beforeEach(() => {
    registerMock.mockReset()
    verifyMock.mockReset()
    window.localStorage.clear()
  })

  it('shows the form when para contains only a first name', () => {
    render(<RsvpForm eventId="1" invitedName="Anderson" />)

    expect(screen.getAllByRole('textbox')).toHaveLength(3)
    expect(screen.getByLabelText('Nombre')).toHaveValue('Anderson')
    expect(screen.getByPlaceholderText('Ingresa tu apellido')).toHaveValue('')
    expect(screen.queryByText('Contacta a los organizadores')).not.toBeInTheDocument()
  })

  it.each([null, '', '   '])('disables registration when para is %s', (name) => {
    render(<RsvpForm eventId="1" invitedName={name} />)

    expect(screen.queryAllByRole('textbox')).toHaveLength(0)
    expect(screen.getByRole('status')).toHaveTextContent('Contacta a los organizadores')
  })

  it.each([
    ['Sebastian', 'Sebastian', ''],
    ['Sebastian Viveros', 'Sebastian', 'Viveros'],
    ['Laura Garcia Lopez', 'Laura', 'Garcia Lopez'],
    ['Juan Pablo Rodriguez', 'Juan', 'Pablo Rodriguez'],
    ['Daniel De La Cruz', 'Daniel', 'De La Cruz'],
    ['María García', 'María', 'García'],
    ["María-José D'Ávila Peña", 'María-José', "D'Ávila Peña"],
    ['  Laura   Garcia  Lopez  ', 'Laura', 'Garcia Lopez'],
  ])('prefills the decoded invitation %s', (name, firstName, lastName) => {
    const query = parseInvitationQuery(`?evento=2&para=${encodeURIComponent(name)}`)
    render(<RsvpForm eventId="2" invitedName={query.primaryGuestName} />)

    expect(screen.getByLabelText('Nombre')).toHaveValue(firstName)
    expect(screen.getByLabelText('Apellido')).toHaveValue(lastName)
    expect(screen.getByLabelText('Número de cédula')).toHaveValue('')
    expect(screen.getByText(/Hemos completado tu nombre/)).toBeInTheDocument()
    expect(registerMock).not.toHaveBeenCalled()
  })

  it('submits the full form when para contains only the first name', async () => {
    registerMock.mockResolvedValue({
      success: true,
      code: 'REGISTRATION_SUCCESS',
      id: 1,
      message: 'Tu asistencia ha sido confirmada correctamente',
    })
    render(<RsvpForm eventId="1" invitedName="Anderson" />)
    fireEvent.change(screen.getByLabelText('Nombre'), {
      target: { value: 'Anderson' },
    })
    fireEvent.change(screen.getByLabelText('Apellido'), {
      target: { value: 'Cualquier Apellido' },
    })
    fireEvent.change(screen.getByLabelText('Número de cédula'), {
      target: { value: '12345678' },
    })
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar mi asistencia' }))

    expect(
      await screen.findByRole('heading', { name: '¡Estás en la lista!' }),
    ).toBeInTheDocument()
    expect(registerMock).toHaveBeenCalledWith(
      expect.objectContaining({
        invitedName: 'Anderson',
        lastName: 'Cualquier Apellido',
        eventId: 1,
      }),
    )
  })

  it('keeps exactly the three requested visible inputs', () => {
    renderValidInvitation()

    expect(screen.getAllByRole('textbox')).toHaveLength(3)
    expect(screen.getByRole('checkbox')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Ingresa tu nombre')).toHaveValue('Sebastián')
    expect(screen.getByLabelText('Número de cédula')).toHaveAttribute(
      'inputmode',
      'numeric',
    )
  })

  it('keeps edits on rerender and resets for a different invitation or event', () => {
    const renderConfirmation = (eventId: '1' | '2', name: string) => (
      <StrictMode>
        <Confirmation
          event={EVENT_CATALOG.variants[eventId]}
          invitedName={name}
          shared={EVENT_CATALOG.shared}
        />
      </StrictMode>
    )
    const { rerender } = render(renderConfirmation('1', 'Juan Pablo Rodriguez'))
    fireEvent.change(screen.getByLabelText('Nombre'), {
      target: { value: 'Juan Pablo' },
    })
    fireEvent.change(screen.getByLabelText('Apellido'), {
      target: { value: 'Rodriguez' },
    })
    fireEvent.change(screen.getByLabelText('Número de cédula'), {
      target: { value: '12345678' },
    })

    rerender(renderConfirmation('1', 'Juan Pablo Rodriguez'))
    expect(screen.getByLabelText('Nombre')).toHaveValue('Juan Pablo')
    expect(screen.getByLabelText('Apellido')).toHaveValue('Rodriguez')
    expect(screen.getByLabelText('Número de cédula')).toHaveValue('12345678')

    rerender(renderConfirmation('1', 'María García'))
    expect(screen.getByLabelText('Nombre')).toHaveValue('María')
    expect(screen.getByLabelText('Apellido')).toHaveValue('García')
    expect(screen.getByLabelText('Número de cédula')).toHaveValue('')

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Editado' } })
    rerender(renderConfirmation('2', 'María García'))
    expect(screen.getByLabelText('Nombre')).toHaveValue('María')
    expect(screen.getByLabelText('Número de cédula')).toHaveValue('')
  })

  it('requires a document and submits corrected names with the original para', async () => {
    const originalName = '  Juan   Pablo Rodriguez  '
    const query = parseInvitationQuery(`?evento=1&para=${encodeURIComponent(originalName)}`)
    registerMock.mockResolvedValue({
      success: true,
      code: 'REGISTRATION_SUCCESS',
      message: 'Registro exitoso',
    })
    render(<RsvpForm eventId="1" invitedName={query.primaryGuestName} />)
    fireEvent.change(screen.getByLabelText('Nombre'), {
      target: { value: 'Juan Pablo' },
    })
    fireEvent.change(screen.getByLabelText('Apellido'), {
      target: { value: 'Rodriguez' },
    })
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar mi asistencia' }))
    expect(screen.getByText('El número de cédula es obligatorio.')).toBeInTheDocument()
    expect(registerMock).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText('Número de cédula'), {
      target: { value: '12345678' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar mi asistencia' }))
    await waitFor(() =>
      expect(registerMock).toHaveBeenCalledWith(
        expect.objectContaining({
          firstName: 'Juan Pablo',
          lastName: 'Rodriguez',
          invitedName: originalName,
          eventId: 1,
        }),
      ),
    )
  })

  it('enables submission only while consent is checked', () => {
    renderValidInvitation()
    const submit = screen.getByRole('button', { name: 'Confirmar mi asistencia' })
    const consent = screen.getByRole('checkbox')

    expect(submit).toBeDisabled()
    fireEvent.click(submit)
    expect(registerMock).not.toHaveBeenCalled()

    fireEvent.click(consent)
    expect(submit).toBeEnabled()

    fireEvent.click(consent)
    expect(submit).toBeDisabled()
  })

  it('prevents an invitation mismatch after consent', async () => {
    renderValidInvitation()
    fireEvent.change(screen.getByLabelText('Nombre'), {
      target: { value: 'Anderson' },
    })
    fireEvent.change(screen.getByLabelText('Apellido'), {
      target: { value: 'Viveros' },
    })
    fireEvent.change(screen.getByLabelText('Número de cédula'), {
      target: { value: '12345678' },
    })
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar mi asistencia' }))

    expect(
      await screen.findByText(
        'Los datos ingresados no corresponden a la persona invitada. Verifica tu nombre y apellido e inténtalo nuevamente.',
      ),
    ).toBeInTheDocument()
    expect(registerMock).not.toHaveBeenCalled()
  })

  it('removes non-digits from the document field', () => {
    renderValidInvitation()

    fireEvent.change(screen.getByLabelText('Número de cédula'), {
      target: { value: '12a-34' },
    })

    expect(screen.getByLabelText('Número de cédula')).toHaveValue('1234')
  })

  it('submits once while loading and shows the successful state', async () => {
    let resolveRequest:
      | ((value: {
          success: true
          code: 'REGISTRATION_SUCCESS'
          id: number
          message: string
        }) => void)
      | undefined
    registerMock.mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve
      }),
    )
    renderValidInvitation()
    fillForm()
    const submit = screen.getByRole('button', { name: 'Confirmar mi asistencia' })

    fireEvent.click(submit)
    fireEvent.click(submit)

    expect(registerMock).toHaveBeenCalledTimes(1)
    expect(
      screen.getByRole('button', { name: /Confirmando asistencia/ }),
    ).toBeDisabled()
    expect(screen.getByLabelText('Nombre')).toBeDisabled()

    resolveRequest?.({
      success: true,
      code: 'REGISTRATION_SUCCESS',
      id: 1,
      message: 'Tu asistencia ha sido confirmada correctamente',
    })

    expect(
      await screen.findByRole('heading', { name: '¡Estás en la lista!' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.getByText('Nos vemos en la pista de baile')).toBeInTheDocument()
  })

  it('shows duplicate information without replacing the entered values', async () => {
    registerMock.mockResolvedValue({
      success: false,
      code: 'DUPLICATE_REGISTRATION',
      message:
        'El número de cédula ya está registrado. Verifica tu nombre y apellido o contacta con los organizadores.',
    })
    renderValidInvitation()
    fillForm()

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar mi asistencia' }))

    expect(
      await screen.findByText(/El número de cédula ya está registrado/),
    ).toBeInTheDocument()
    expect(screen.getByText(/Si los datos son tuyos/)).toBeInTheDocument()
    expect(screen.getByLabelText('Número de cédula')).toHaveValue('12345678')
  })

  it('replaces the form with a persisted QR pass after registration', async () => {
    registerMock.mockResolvedValue({
      success: true,
      code: 'REGISTRATION_SUCCESS',
      id: 28,
      accessToken: '9c8a5e1b-18a4-4f0e-a6d4-7f58ca3d9f2b',
      firstName: 'Sebastian',
      lastName: 'Viveros',
      eventId: 2,
      eventName: 'Novena Bailable',
      message: 'Tu asistencia ha sido confirmada correctamente',
    })
    const { unmount } = renderValidInvitation()
    completePrefilledForm()

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar mi asistencia' }))

    const pass = await screen.findByLabelText('Entrada digital')
    expect(pass).toHaveTextContent('Sebastian Viveros')
    expect(pass).toHaveTextContent('Registro #0028')
    expect(screen.getByLabelText('Código QR de acceso')).toHaveAttribute(
      'data-qr-value',
      'ROOFTOP:9c8a5e1b-18a4-4f0e-a6d4-7f58ca3d9f2b',
    )
    expect(pass).not.toHaveTextContent('12345678')

    unmount()
    verifyMock.mockResolvedValue({
      success: true,
      code: 'VALID_ACCESS',
      guest: {
        id: 28,
        firstName: 'Sebastian',
        lastName: 'Viveros',
        eventId: 2,
        eventName: 'Novena Bailable',
        checkedIn: false,
      },
    })
    renderValidInvitation()

    expect(screen.queryByLabelText('Nombre')).not.toBeInTheDocument()
    expect(await screen.findByLabelText('Entrada digital')).toBeInTheDocument()
    expect(registerMock).toHaveBeenCalledTimes(1)
    expect(verifyMock).toHaveBeenCalledWith('9c8a5e1b-18a4-4f0e-a6d4-7f58ca3d9f2b')
  })

  it('recovers an existing pass with the recovered copy', async () => {
    registerMock.mockResolvedValue({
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
    })
    renderValidInvitation()
    completePrefilledForm()

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar mi asistencia' }))

    expect(
      await screen.findByRole('article', { name: 'Entrada digital' }),
    ).toHaveTextContent('Ya habías registrado tus datos')
    expect(screen.getByLabelText('Código QR de acceso')).toHaveAttribute(
      'data-qr-value',
      'ROOFTOP:9c8a5e1b-18a4-4f0e-a6d4-7f58ca3d9f2b',
    )
    expect(screen.getByText('¡Ya estás en la lista!')).toBeInTheDocument()
  })

  it('shows an already checked-in registration without a QR or download button', async () => {
    registerMock.mockResolvedValue({
      success: true,
      code: 'GUEST_ALREADY_CHECKED_IN',
      id: 28,
      firstName: 'Sebastian',
      lastName: 'Viveros',
      eventId: 2,
      eventName: 'Novena Bailable',
      checkedIn: true,
      checkedInAt: '2026-12-21T01:30:00.000Z',
      message: 'Tu entrada ya fue utilizada',
    })
    renderValidInvitation()
    completePrefilledForm()

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar mi asistencia' }))

    expect(
      await screen.findByRole('heading', { name: '¡Ya estás dentro!' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Sebastian Viveros')).toBeInTheDocument()
    expect(screen.getByText(/20 de diciembre de 2026/)).toBeInTheDocument()
    expect(screen.queryByLabelText('Código QR de acceso')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Guardar mi entrada' }),
    ).not.toBeInTheDocument()
  })

  it('shows registration mismatches as a generic form message', async () => {
    registerMock.mockResolvedValue({
      success: false,
      code: 'REGISTRATION_MISMATCH',
      message:
        'No pudimos validar tus datos. Verifica la información ingresada o contacta con los organizadores.',
    })
    renderValidInvitation()
    fillForm()

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar mi asistencia' }))

    expect(await screen.findByText(/No pudimos validar tus datos/)).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre')).toHaveValue('  SEBASTIAN ')
  })

  it('shows a checked-in state after reloading a stored pass', async () => {
    saveAccessPass(
      { eventId: '2', invitedName: 'Sebastián Viveros' },
      {
        id: 28,
        firstName: 'Sebastian',
        lastName: 'Viveros',
        eventId: 2,
        eventName: 'Novena Bailable',
        accessToken: '9c8a5e1b-18a4-4f0e-a6d4-7f58ca3d9f2b',
      },
    )
    verifyMock.mockResolvedValue({
      success: false,
      code: 'ALREADY_CHECKED_IN',
      message: 'Esta entrada ya fue utilizada',
      guest: {
        firstName: 'Sebastian',
        lastName: 'Viveros',
        eventName: 'Novena Bailable',
        checkedIn: true,
        checkedInAt: '2026-12-21T01:30:00.000Z',
      },
    })

    renderValidInvitation()

    expect(
      await screen.findByRole('heading', { name: '¡Ya estás dentro!' }),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText('Código QR de acceso')).not.toBeInTheDocument()
  })

  it('removes an invalid stored pass and shows the form again', async () => {
    const invitationPassKey = 'rooftop-access-pass:v1:2:sebastian%20viveros'
    saveAccessPass(
      { eventId: '2', invitedName: 'Sebastián Viveros' },
      {
        id: 28,
        firstName: 'Sebastian',
        lastName: 'Viveros',
        eventId: 2,
        eventName: 'Novena Bailable',
        accessToken: '9c8a5e1b-18a4-4f0e-a6d4-7f58ca3d9f2b',
      },
    )
    verifyMock.mockResolvedValue({
      success: false,
      code: 'INVALID_ACCESS',
      message: 'La entrada no es válida',
    })

    renderValidInvitation()

    expect(
      await screen.findByText(/La entrada guardada ya no es válida/),
    ).toBeInTheDocument()
    expect(window.localStorage.getItem(invitationPassKey)).toBeNull()
    expect(screen.getByLabelText('Nombre')).toHaveValue('Sebastián')
    expect(screen.getByLabelText('Apellido')).toHaveValue('Viveros')
    expect(screen.getByLabelText('Número de cédula')).toHaveValue('')
  })

  it('keeps a stored pass during temporary verification errors', async () => {
    saveAccessPass(
      { eventId: '2', invitedName: 'Sebastián Viveros' },
      {
        id: 28,
        firstName: 'Sebastian',
        lastName: 'Viveros',
        eventId: 2,
        eventName: 'Novena Bailable',
        accessToken: '9c8a5e1b-18a4-4f0e-a6d4-7f58ca3d9f2b',
      },
    )
    verifyMock.mockRejectedValue(
      new RsvpServiceError('network', 'No pudimos conectar con la verificación.'),
    )

    renderValidInvitation()

    expect(
      await screen.findByRole('heading', { name: 'No pudimos verificar tu entrada' }),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText('Código QR de acceso')).not.toBeInTheDocument()
    expect(window.localStorage.length).toBe(1)
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  })

  it('does not invalidate a stored pass when verification is disabled', async () => {
    saveAccessPass(
      { eventId: '2', invitedName: 'Sebastián Viveros' },
      {
        id: 28,
        firstName: 'Sebastian',
        lastName: 'Viveros',
        eventId: 2,
        eventName: 'Novena Bailable',
        accessToken: '9c8a5e1b-18a4-4f0e-a6d4-7f58ca3d9f2b',
      },
    )
    verifyMock.mockResolvedValue({
      success: false,
      code: 'VERIFICATION_DISABLED',
      message: 'El sistema de verificación no está disponible',
    })

    renderValidInvitation()

    expect(
      await screen.findByRole('heading', { name: 'Servicio no disponible' }),
    ).toBeInTheDocument()
    expect(window.localStorage.length).toBe(1)
    expect(screen.queryByLabelText('Código QR de acceso')).not.toBeInTheDocument()
  })

  it('does not restore another invitation pass', () => {
    window.localStorage.setItem(
      'rooftop-access-pass:v1:2:sebastian%20viveros',
      JSON.stringify({
        id: 28,
        firstName: 'Sebastian',
        lastName: 'Viveros',
        eventId: 2,
        eventName: 'Novena Bailable',
        accessToken: '9c8a5e1b-18a4-4f0e-a6d4-7f58ca3d9f2b',
      }),
    )

    render(<RsvpForm eventId="2" invitedName="Otra Persona" />)

    expect(screen.getAllByRole('textbox')).toHaveLength(3)
    expect(screen.queryByLabelText('Entrada digital')).not.toBeInTheDocument()
  })

  it('keeps the form values and allows retrying after a connection error', async () => {
    registerMock.mockRejectedValue(new Error('offline'))
    renderValidInvitation()
    fillForm()

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar mi asistencia' }))

    expect(
      await screen.findByText(
        'No pudimos completar tu registro. Inténtalo nuevamente.',
      ),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Confirmar mi asistencia' }),
      ).toBeEnabled(),
    )
    expect(screen.getByLabelText('Nombre')).toHaveValue('  SEBASTIAN ')
  })
})

import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { registerRsvp } from '../../../infrastructure/rsvp-service'
import RsvpForm from './RsvpForm'

vi.mock('../../../infrastructure/rsvp-service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../infrastructure/rsvp-service')>()),
  registerRsvp: vi.fn(),
}))

vi.mock('framer-motion', async (importOriginal) => ({
  ...(await importOriginal<typeof import('framer-motion')>()),
  useReducedMotion: () => true,
}))

const registerMock = vi.mocked(registerRsvp)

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

describe('RsvpForm', () => {
  beforeEach(() => {
    registerMock.mockReset()
  })

  it('shows the form when para contains only a first name', () => {
    render(<RsvpForm eventId="1" invitedName="Anderson" />)

    expect(screen.getAllByRole('textbox')).toHaveLength(3)
    expect(screen.queryByText('Contacta a los organizadores')).not.toBeInTheDocument()
  })

  it('disables registration when para is missing', () => {
    render(<RsvpForm eventId="1" invitedName={null} />)

    expect(screen.queryAllByRole('textbox')).toHaveLength(0)
    expect(screen.getByRole('status')).toHaveTextContent('Contacta a los organizadores')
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
    expect(screen.getByPlaceholderText('Ingresa tu nombre')).toHaveValue('')
    expect(screen.getByLabelText('Número de cédula')).toHaveAttribute(
      'inputmode',
      'numeric',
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
      message: 'Ya has registrado tus datos',
    })
    renderValidInvitation()
    fillForm()

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar mi asistencia' }))

    expect(await screen.findByText('Ya has registrado tus datos')).toBeInTheDocument()
    expect(
      screen.getByText('No es necesario realizar el registro nuevamente.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Número de cédula')).toHaveValue('12345678')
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

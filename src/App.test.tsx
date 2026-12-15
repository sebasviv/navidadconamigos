import { render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { EVENT_CATALOG } from './data/event-catalog'
import Confirmation from './presentation/components/confirmation/Confirmation'

describe('App', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/')
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  })

  it('enables RSVP for the original invitation URL using para alone', () => {
    window.history.replaceState({}, '', '/?evento=2&para=Sebastian')
    render(<App />)

    const confirmation = screen.getByRole('region', { name: 'Celebremos juntos' })
    expect(within(confirmation).getByLabelText('Nombre')).toBeInTheDocument()
    expect(within(confirmation).getByLabelText('Apellido')).toBeRequired()
  })

  it('does not use nombre or apellido as RSVP invitation identity', () => {
    window.history.replaceState({}, '', '/?evento=2&nombre=Laura&apellido=García')
    render(<App />)

    const confirmation = screen.getByRole('region', { name: 'Celebremos juntos' })
    expect(within(confirmation).queryByLabelText('Nombre')).not.toBeInTheDocument()
    expect(within(confirmation).getByRole('status')).toHaveTextContent(
      'Contacta a los organizadores',
    )
  })

  it('renders the generic invitation when no event is selected', () => {
    render(<App />)

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Christmas Rooftop Experience 2026',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('TE ESPERAMOS')).toBeInTheDocument()
    expect(
      screen.getByLabelText('Reproductor de música de la invitación'),
    ).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toHaveTextContent(
      'Una celebración para compartir entre amigos.',
    )
  })

  it.each(['', '?evento=1', '?evento=2'])(
    'shows the developer signature and secure links for %s',
    (query) => {
      window.history.replaceState({}, '', `/${query}`)
      render(<App />)

      const footer = screen.getByRole('contentinfo')
      expect(
        within(footer).queryByRole('img', { name: 'Logotipo de Avorel Core' }),
      ).toBeNull()
      expect(
        within(footer).getByRole('heading', { name: '¿Te gustó esta invitación?' }),
      ).toBeInTheDocument()
      expect(footer).toHaveTextContent('Podemos crear algo igual de especial para ti.')
      expect(footer).toHaveTextContent('Sebastian Viveros · Avorel Core')
      expect(footer).toHaveTextContent(
        '© 2026 Avorel Core. Todos los derechos reservados.',
      )
      const links = within(footer).getAllByRole('link')
      expect(links).toHaveLength(2)
      for (const link of links) {
        expect(link).toHaveAttribute('href', 'https://avorelcore.com')
        expect(link).toHaveAttribute('target', '_blank')
        expect(link).toHaveAttribute('rel', 'noopener noreferrer')
      }
    },
  )

  it('renders the selected event and personalized guest name', () => {
    window.history.replaceState({}, '', '/?evento=1&para=Daniel')

    render(<App />)

    expect(
      screen.getByRole('heading', {
        name: EVENT_CATALOG.variants['1'].title,
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('ANDER FEST 2026')).toBeInTheDocument()
    expect(screen.getByText('Para Daniel')).toBeInTheDocument()
    expect(
      screen.queryByText(/Trae algún alimento o bebida navideña/),
    ).not.toBeInTheDocument()
  })

  it('resolves the second event from its query parameter', () => {
    window.history.replaceState({}, '', '/?evento=2&nombre=Laura')

    render(<App />)

    expect(screen.getByRole('heading', { name: 'NOVENA BAILABLE' })).toBeInTheDocument()
    expect(screen.getByText('CHRISTMAS EDITION 2026')).toBeInTheDocument()
    expect(screen.getByText('Para Laura')).toBeInTheDocument()
    expect(
      screen.getByText(EVENT_CATALOG.variants['2'].additionalInstruction),
    ).toBeInTheDocument()
  })

  it('uses the generic invitation for an invalid event value', () => {
    window.history.replaceState({}, '', '/?evento=99&para=Daniel')

    render(<App />)

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Christmas Rooftop Experience 2026',
      }),
    ).toBeInTheDocument()
    expect(screen.queryByText('Para Daniel')).not.toBeInTheDocument()
  })

  it.each([
    ['', 'Christmas Rooftop Experience 2026'],
    ['?evento=1', 'Anderson Fest 2026'],
    ['?evento=2', 'Novena Bailable 2026'],
    ['?evento=99', 'Christmas Rooftop Experience 2026'],
  ])('shows the footer title for %s', (query, title) => {
    window.history.replaceState({}, '', `/${query}`)

    render(<App />)

    expect(within(screen.getByRole('contentinfo')).getByText(title)).toBeInTheDocument()
  })

  it.each(['1', '2'])('shows the rooftop and brands in order for event %s', (event) => {
    window.history.replaceState({}, '', `/?evento=${event}`)
    render(<App />)

    const plan = screen.getByRole('region', { name: 'Una fiesta para recordar' })
    const gallery = within(plan).getByRole('region', {
      name: 'Nos vemos en el rooftop',
    })
    expect(within(gallery).getAllByRole('button')).toHaveLength(5)
    const video = within(gallery).getByLabelText('Video del rooftop')
    expect(video).toHaveAttribute('controls')
    expect(video).toHaveAttribute('preload', 'none')
    expect(video).toHaveAttribute(
      'src',
      expect.stringContaining('vercel-storage.com/video_rooftop_comprimido.mp4'),
    )
    expect(video).toHaveAttribute('poster', expect.stringContaining('rooftop_1'))
    expect(
      screen.getByRole('button', { name: 'Reproducir música' }),
    ).toBeInTheDocument()

    const brands = screen.getByRole('region', { name: 'Marcas que nos apoyan' })
    const items = within(brands).getAllByRole('listitem')
    expect(
      items.map((item) => within(item).getByRole('img').getAttribute('alt')),
    ).toEqual([
      'Logotipo de Avorel Core',
      'Logotipo de Casa IPhone',
      'Logotipo de A&E Ingeniería',
      'Logotipo de Plur',
      "Logotipo de Mama's Garden",
      'Logotipo de Aftermood',
      'Logotipo de mokai',
      'Logotipo de Gaviota',
      'Logotipo de Aira',
      'Logotipo de Alvagara',
      'Logotipo de HQD',
      'Logotipo de Punto Licores',
      'Logotipo de Save Band',
    ])
    for (const item of items) {
      expect(item.querySelector('img')).toHaveAttribute(
        'src',
        expect.stringMatching(/logo_/),
      )
    }
  })

  it('keeps event-specific sections hidden for the generic invitation', () => {
    render(<App />)

    expect(
      screen.queryByRole('region', { name: 'Nos vemos en el rooftop' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('region', { name: 'Marcas que nos apoyan' }),
    ).not.toBeInTheDocument()
  })

  it.each(['1', '2'] as const)(
    'shows the correct attendance links and navigation for event %s',
    (eventValue) => {
      window.history.replaceState({}, '', `/?evento=${eventValue}`)
      render(<App />)

      const event = EVENT_CATALOG.variants[eventValue]
      const confirmation = screen.getByRole('region', {
        name: 'Celebremos juntos',
      })
      expect(within(confirmation).getByText('Con invitación')).toBeInTheDocument()
      expect(within(confirmation).getByText('Gratis')).toBeInTheDocument()
      expect(within(confirmation).getByText('Acceso personal')).toBeInTheDocument()
      expect(within(confirmation).getByText('Invitado adicional')).toBeInTheDocument()
      expect(within(confirmation).getByText('$20.000')).toBeInTheDocument()
      expect(within(confirmation).getByText('COP por persona')).toBeInTheDocument()
      expect(confirmation).toHaveTextContent(EVENT_CATALOG.shared.entry.note)
      expect(
        within(confirmation).getByText(
          'Unirte al grupo no registra ni confirma tu asistencia.',
        ),
      ).toBeInTheDocument()
      expect(
        within(confirmation).getByRole('link', { name: 'Abrir grupo de WhatsApp' }),
      ).toHaveAttribute('href', event.whatsappUrl)
      const calendar = new URL(
        within(confirmation)
          .getByRole('link', { name: 'Agregar a Google Calendar' })
          .getAttribute('href')!,
      )
      expect(calendar.searchParams.get('text')).toBe(event.title)
      expect(confirmation.querySelector('svg')).toBeInTheDocument()

      const nav = screen.getByRole('navigation', {
        name: 'Navegación de la invitación',
      })
      const links = within(nav).getAllByRole('link')
      expect(links.map((link) => link.getAttribute('aria-label'))).toEqual([
        'Inicio',
        'El plan',
        'Line-up',
        'Cómo asistir',
      ])
      expect(links.map((link) => link.getAttribute('href'))).toEqual([
        '#hero',
        '#plan',
        '#lineup',
        '#confirmation',
      ])
      for (const link of links) {
        expect(
          document.getElementById(link.getAttribute('href')!.slice(1)),
        ).not.toBeNull()
      }
    },
  )

  it('shows only general attendance information and valid navigation for a generic invitation', () => {
    render(<App />)

    const confirmation = screen.getByRole('region', { name: 'Celebremos juntos' })
    expect(within(confirmation).getByText('$20.000')).toBeInTheDocument()
    expect(confirmation).toHaveTextContent(EVENT_CATALOG.shared.entry.note)
    expect(within(confirmation).queryByRole('link')).not.toBeInTheDocument()
    expect(confirmation.querySelector('svg')).not.toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Navegación de la invitación' })
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.getAttribute('aria-label')),
    ).toEqual(['Inicio', 'Cómo asistir'])
  })

  it('uses the configured additional guest price', () => {
    const shared = {
      ...EVENT_CATALOG.shared,
      entry: {
        ...EVENT_CATALOG.shared.entry,
        additionalGuest: {
          ...EVENT_CATALOG.shared.entry.additionalGuest,
          amount: 35000,
        },
      },
    }

    render(
      <Confirmation
        event={null}
        invitedName={null}
        shared={shared}
      />,
    )

    expect(screen.getByText('$35.000')).toBeInTheDocument()
    expect(screen.queryByText('$20.000')).not.toBeInTheDocument()
  })

  it('shows a long valid name once in the cover and prioritizes para', () => {
    const name = 'Alejandra '.repeat(7).trim()
    window.history.replaceState(
      {},
      '',
      `/?evento=2&para=${encodeURIComponent(name)}&nombre=Otra`,
    )
    render(<App />)

    const hero = screen.getByRole('region', { name: 'NOVENA BAILABLE' })
    expect(within(hero).getByText(`Para ${name}`)).toBeInTheDocument()
    expect(screen.getAllByText(`Para ${name}`)).toHaveLength(1)
    expect(screen.queryByText('Para Otra')).not.toBeInTheDocument()
  })
})

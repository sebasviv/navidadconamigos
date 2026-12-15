import type { EventCatalog } from '../domain/entities/event'
import { MUSIC_SCHEDULE } from './music-schedule'

export const EVENT_CATALOG = {
  shared: {
    footerTitle: 'Christmas Rooftop Experience 2026',
    schedule: {
      startsAt: '2026-12-20T09:00:00-05:00',
      endsAt: '2026-12-21T00:40:00-05:00',
      timeZone: 'America/Bogota',
    },
    address: 'Cl. 89a #21-31, Bogotá',
    theme: 'Navidad',
    dressCode: 'Tu mejor outfit navideño.',
    entry: {
      invitation: {
        label: 'Con invitación',
        value: 'Gratis',
        detail: 'Acceso personal',
      },
      additionalGuest: {
        label: 'Invitado adicional',
        amount: 20000,
        currency: 'COP',
        detail: 'COP por persona',
      },
      note: 'Este es un evento privado. Si deseas venir con un acompañante, coordina previamente con los anfitriones.',
    },
    musicGenres: [
      'Techno',
      'Melodic',
      'Melodic Techno',
      'Progressive',
      'Progressive house',
      'Tech house',
      'House',
      'Reggaeton',
      'Latina',
      'Música navideña',
    ],
    musicSchedule: MUSIC_SCHEDULE,
    hosts: ['Sebas Viveros', 'Anderson Mendez'],
  },
  variants: {
    '1': {
      id: 'anderson-30',
      queryValue: '1',
      eyebrow: 'ANDER FEST 2026',
      footerTitle: 'Anderson Fest 2026',
      title: '30TH BIRTHDAY CELEBRATION',
      titleLines: ['30TH BIRTHDAY', 'CELEBRATION'],
      subtitle: 'Nueva década. Mismo desorden.',
      description:
        'Una celebración de cumpleaños entre amigos, con DJs en vivo, asado colombiano y música para bailar hasta la madrugada.',
      whatsappUrl: 'https://chat.whatsapp.com/JJPJFCaVdsX8KVshZ5xj7J',
      additionalInstruction:
        'Si te animas, trae algún antojito navideño o tu bebida favorita para compartir entre todos.',
    },
    '2': {
      id: 'christmas-novena',
      queryValue: '2',
      eyebrow: 'CHRISTMAS EDITION 2026',
      footerTitle: 'Novena Bailable 2026',
      title: 'NOVENA BAILABLE',
      titleLines: ['NOVENA', 'Bailable.'],
      subtitle: 'La tradición se encuentra con la pista de baile.',
      description:
        'Una novena colombiana entre amigos que combina la tradición con la pista de baile, DJs en vivo y música para celebrar la Navidad.',
      whatsappUrl: 'https://chat.whatsapp.com/JQwh0dczIdDCSLwbmkZfzx',
      additionalInstruction:
        'Si te animas, trae algún antojito navideño o tu bebida favorita para compartir entre todos.',
    },
  },
} as const satisfies EventCatalog

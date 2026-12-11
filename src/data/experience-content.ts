import { invitationAssets } from '../assets'

export interface Brand {
  name: string
  logo: string
  url?: string
  lightBackground?: boolean
  logoCropAspectRatio?: number
  width?: { mobile: number; desktop: number }
}

export const DEVELOPER_CREDIT = {
  company: 'Avorel Core',
  author: 'Sebastian Viveros',
  year: 2026,
  url: 'https://avorelcore.com',
} as const

export const BRANDS: readonly Brand[] = [
  {
    name: 'Avorel Core',
    logo: invitationAssets.brands.avorelCore,
    lightBackground: true,
  },
  {
    name: 'Casa IPhone',
    logo: invitationAssets.brands.casaIphone,
    lightBackground: true,
  },
  {
    name: 'A&E Ingeniería',
    logo: invitationAssets.brands.aeIngenieria,
  },
  {
    name: 'Plur',
    logo: invitationAssets.brands.plur,
  },
  {
    name: "Mama's Garden",
    logo: invitationAssets.brands.mamasGarden,
  },
  {
    name: 'Aftermood',
    logo: invitationAssets.brands.aftermood,
  },
  {
    name: 'mokai',
    logo: invitationAssets.brands.mokai,
  },
  {
    name: 'Gaviota',
    logo: invitationAssets.brands.gaviota,
  },
  {
    name: 'Aira',
    logo: invitationAssets.brands.aira,
    logoCropAspectRatio: 2.6,
  },
  {
    name: 'Alvagara',
    logo: invitationAssets.brands.alvagara,
  },
  {
    name: 'HQD',
    logo: invitationAssets.brands.hqd,
    lightBackground: true,
  },
  {
    name: 'Punto Licores',
    logo: invitationAssets.brands.puntoLicores,
  },
  {
    name: 'Save Band',
    logo: invitationAssets.brands.saveBand,
    lightBackground: true,
  },
]

export const ROOFTOP_PHOTOS = [
  {
    src: invitationAssets.rooftop.photos[0],
    alt: 'Terraza con jardineras y vista de la ciudad bajo un cielo nublado.',
    width: 1440,
    height: 960,
  },
  {
    src: invitationAssets.rooftop.photos[1],
    alt: 'Zona cubierta con parrilla junto a la sala exterior de la terraza.',
    width: 1440,
    height: 960,
  },
  {
    src: invitationAssets.rooftop.photos[2],
    alt: 'Sala exterior de la terraza con vista a la ciudad.',
    width: 1440,
    height: 960,
  },
  {
    src: invitationAssets.rooftop.photos[3],
    alt: 'Terraza con mesas, jardineras y vista a las montañas.',
    width: 1066,
    height: 1600,
  },
] as const

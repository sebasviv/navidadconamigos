import type { MusicSchedule } from './music-schedule'

export type EventQueryValue = '1' | '2'

export type EventId = 'anderson-30' | 'christmas-novena'

export interface EventSchedule {
  readonly startsAt: string
  readonly endsAt: string
  readonly timeZone: string
}

export interface EntryInformation {
  readonly invitation: {
    readonly label: string
    readonly value: string
    readonly detail: string
  }
  readonly additionalGuest: {
    readonly label: string
    readonly amount: number
    readonly currency: string
    readonly detail: string
  }
  readonly note: string
}

export interface SharedEventDetails {
  readonly footerTitle: string
  readonly schedule: EventSchedule
  readonly address: string
  readonly theme: string
  readonly dressCode: string
  readonly entry: EntryInformation
  readonly musicGenres: readonly string[]
  readonly musicSchedule: MusicSchedule
  readonly hosts: readonly string[]
}

export interface EventVariant {
  readonly id: EventId
  readonly queryValue: EventQueryValue
  readonly eyebrow?: string
  readonly footerTitle: string
  readonly title: string
  readonly titleLines: readonly string[]
  readonly subtitle: string
  readonly description: string
  readonly whatsappUrl: string
  readonly additionalInstruction?: string
}

export interface EventCatalog {
  readonly shared: SharedEventDetails
  readonly variants: Readonly<Record<EventQueryValue, EventVariant>>
}

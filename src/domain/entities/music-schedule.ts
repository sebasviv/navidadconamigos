export interface DjSet {
  readonly id: string
  readonly artistName: string
  readonly artists: readonly string[]
  readonly startAt: string
  readonly endAt: string
  readonly isBackToBack: boolean
  readonly isClosingSet: boolean
  readonly description?: string
  readonly specialEffects?: readonly string[]
}

export interface MusicSchedule {
  readonly timeZone: 'America/Bogota'
  readonly sets: readonly DjSet[]
}

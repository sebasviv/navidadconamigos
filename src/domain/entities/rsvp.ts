import type { EventQueryValue } from './event'

export interface RsvpRegistration {
  readonly firstName: string
  readonly lastName: string
  readonly documentNumber: string
  readonly eventId: 1 | 2
  readonly invitedName: string
}

export type RsvpResponseCode =
  | 'REGISTRATION_SUCCESS'
  | 'DUPLICATE_REGISTRATION'
  | 'INVITATION_MISMATCH'
  | 'INVALID_EVENT'
  | 'VALIDATION_ERROR'
  | 'NAME_REVIEW_REQUIRED'
  | 'LOCK_TIMEOUT'
  | 'INTERNAL_ERROR'

export interface RsvpResponse {
  readonly success: boolean
  readonly code: RsvpResponseCode
  readonly message: string
  readonly id?: number
}

export interface RsvpFieldValues {
  readonly firstName: string
  readonly lastName: string
  readonly documentNumber: string
}

export type RsvpFieldErrors = Partial<Record<keyof RsvpFieldValues, string>>

export interface RsvpInvitation {
  readonly eventId: EventQueryValue
  readonly invitedName: string
}

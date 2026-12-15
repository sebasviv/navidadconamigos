import type { EventQueryValue } from './event'

export interface RsvpRegistration {
  readonly action: 'register'
  readonly firstName: string
  readonly lastName: string
  readonly documentNumber: string
  readonly eventId: 1 | 2
  readonly invitedName: string
}

export type RsvpResponseCode =
  | 'REGISTRATION_SUCCESS'
  | 'REGISTRATION_ALREADY_EXISTS'
  | 'GUEST_ALREADY_CHECKED_IN'
  | 'REGISTRATION_MISMATCH'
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
  readonly accessToken?: string
  readonly firstName?: string
  readonly lastName?: string
  readonly eventId?: 1 | 2
  readonly eventName?: string
  readonly checkedIn?: boolean
  readonly checkedInAt?: string
}

export interface AccessVerificationRequest {
  readonly action: 'verify' | 'checkIn'
  readonly accessToken: string
}

export type AccessResponseCode =
  | 'VALID_ACCESS'
  | 'CHECK_IN_SUCCESS'
  | 'ALREADY_CHECKED_IN'
  | 'INVALID_ACCESS'
  | 'VERIFICATION_DISABLED'
  | 'LOCK_TIMEOUT'
  | 'INTERNAL_ERROR'

export interface VerifiedGuest {
  readonly id?: number
  readonly firstName: string
  readonly lastName: string
  readonly eventId?: 1 | 2
  readonly eventName: string
  readonly checkedIn: boolean
  readonly checkedInAt?: string
}

export interface AccessResponse {
  readonly success: boolean
  readonly code: AccessResponseCode
  readonly message?: string
  readonly guest?: VerifiedGuest
  readonly checkedInAt?: string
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

export interface DigitalAccessPass {
  readonly id: number
  readonly firstName: string
  readonly lastName: string
  readonly eventId: 1 | 2
  readonly eventName: string
  readonly accessToken: string
}

export interface CheckedInRegistration {
  readonly id: number
  readonly firstName: string
  readonly lastName: string
  readonly eventId: 1 | 2
  readonly eventName: string
  readonly checkedInAt: string
}

import type { Timestamp } from '@view-router/foundation/date'

import type { ListRegistrationsResponse } from './schema'
import type { ListRegistrationsEvent } from './workflow'

export const toListRegistrationsResponse = (
  event: ListRegistrationsEvent,
  now: Timestamp,
): ListRegistrationsResponse => ({
  now,
  items: event.registrations.map((registration) => ({
    id: registration.id,
    code: registration.code,
    state: registration.state,
    expired: registration.expired,
    expires_at: registration.expiresAt,
  })),
})

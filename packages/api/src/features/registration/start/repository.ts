import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { deviceRegistrationsTable } from '@view-router/database/tables/device-registrations'
import type { PendingDeviceRegistration } from '@view-router/domain/device-registration'
import { toDate } from '@view-router/foundation/date'

export const saveDeviceRegistration =
  (db: DrizzleDatabase) =>
  async (
    registration: PendingDeviceRegistration,
  ): Promise<PendingDeviceRegistration> => {
    await db.insert(deviceRegistrationsTable).values({
      id: registration.id,

      state: registration.state,
      code: registration.code,
      token_hash: registration.tokenHash,
      expires_at: toDate(registration.expiresAt),

      created_at: toDate(registration.createdAt),
      updated_at: toDate(registration.updatedAt),
    })

    return registration
  }

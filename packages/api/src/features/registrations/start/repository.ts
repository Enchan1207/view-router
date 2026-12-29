import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { toRepositoryUnexpectedError } from '@view-router/database/lib/errors'
import { deviceRegistrationsTable } from '@view-router/database/tables/device-registrations'
import type { PendingDeviceRegistration } from '@view-router/domain/device-registration'
import { toDate } from '@view-router/foundation/date'

export const saveDeviceRegistration =
  (db: DrizzleDatabase) =>
  async (
    registration: PendingDeviceRegistration,
  ): Promise<PendingDeviceRegistration> => {
    try {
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
    } catch (error: unknown) {
      throw toRepositoryUnexpectedError(error)
    }
  }

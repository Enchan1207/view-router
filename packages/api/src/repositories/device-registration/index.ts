import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { toRepositoryUnexpectedError } from '@view-router/database/lib/errors'
import { deviceRegistrationsTable } from '@view-router/database/tables/device-registrations'
import type {
  DeviceRegistration,
  DeviceRegistrationCode,
  DeviceRegistrationId,
  DeviceRegistrationTokenHash,
} from '@view-router/domain/device-registration'
import { dayjs } from '@view-router/foundation/date'
import { eq } from 'drizzle-orm'

export const findDeviceRegistrationByTokenHash =
  (db: DrizzleDatabase) =>
  async (
    tokenHash: DeviceRegistrationTokenHash,
  ): Promise<DeviceRegistration | undefined> => {
    try {
      const stored = await db
        .select()
        .from(deviceRegistrationsTable)
        .where(eq(deviceRegistrationsTable.token_hash, tokenHash))
        .limit(1)
        .then((entries) => entries.at(0))

      if (stored === undefined) {
        return undefined
      }

      return {
        id: stored.id as DeviceRegistrationId,

        state: stored.state,
        code: stored.code as DeviceRegistrationCode,
        tokenHash: stored.token_hash as DeviceRegistrationTokenHash,
        expiresAt: dayjs(stored.expires_at).timestamp(),

        createdAt: dayjs(stored.created_at).timestamp(),
        updatedAt: dayjs(stored.updated_at).timestamp(),
      } satisfies DeviceRegistration
    } catch (error: unknown) {
      throw toRepositoryUnexpectedError(error)
    }
  }

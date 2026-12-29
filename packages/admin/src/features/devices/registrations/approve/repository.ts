import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { deviceRegistrationsTable } from '@view-router/database/tables/device-registrations'
import type {
  ApprovedDeviceRegistration,
  DeviceRegistration,
  DeviceRegistrationCode,
  DeviceRegistrationId,
  DeviceRegistrationTokenHash,
} from '@view-router/domain/device-registration'
import { dayjs, toDate } from '@view-router/foundation/date'
import { and, eq, gt } from 'drizzle-orm'
import { toRepositoryUnexpectedError } from 'src/lib/errors/repository'

export const findRegistration =
  (db: DrizzleDatabase) =>
  async (id: DeviceRegistrationId): Promise<DeviceRegistration | undefined> => {
    try {
      const [row] = await db
        .select()
        .from(deviceRegistrationsTable)
        .where(eq(deviceRegistrationsTable.id, id))
        .limit(1)

      if (row === undefined) {
        return undefined
      }

      return {
        id: row.id as DeviceRegistrationId,
        state: row.state,
        code: row.code as DeviceRegistrationCode,
        tokenHash: row.token_hash as DeviceRegistrationTokenHash,
        createdAt: dayjs(row.created_at).timestamp(),
        updatedAt: dayjs(row.updated_at).timestamp(),
        expiresAt: dayjs(row.expires_at).timestamp(),
      }
    } catch (error: unknown) {
      throw toRepositoryUnexpectedError(error)
    }
  }

export const updateRegistration =
  (db: DrizzleDatabase) =>
  async (registration: ApprovedDeviceRegistration): Promise<boolean> => {
    try {
      const updatedAt = toDate(registration.updatedAt)
      const rows = await db
        .update(deviceRegistrationsTable)
        .set({ state: registration.state, updated_at: updatedAt })
        .where(
          and(
            eq(deviceRegistrationsTable.id, registration.id),
            eq(deviceRegistrationsTable.state, 'pending'),
            gt(deviceRegistrationsTable.expires_at, updatedAt),
          ),
        )
        .returning({ id: deviceRegistrationsTable.id })

      return rows.length > 0
    } catch (error: unknown) {
      throw toRepositoryUnexpectedError(error)
    }
  }

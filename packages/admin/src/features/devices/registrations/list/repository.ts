import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { toRepositoryUnexpectedError } from '@view-router/database/lib/errors'
import { deviceRegistrationsTable } from '@view-router/database/tables/device-registrations'
import type {
  DeviceRegistrationCode,
  DeviceRegistrationId,
} from '@view-router/domain/device-registration'
import type { Timestamp } from '@view-router/foundation/date'
import { dayjs } from '@view-router/foundation/date'
import { desc } from 'drizzle-orm'

type RegistrationRow = {
  id: string
  code: string
  state: 'pending' | 'approved' | 'consumed'
  created_at: Date
  expires_at: Date
}

type RegistrationSummary = {
  id: DeviceRegistrationId
  code: DeviceRegistrationCode
  state: 'pending' | 'approved' | 'consumed'
  createdAt: Timestamp
  expiresAt: Timestamp
}

const toRegistrationSummary = (row: RegistrationRow): RegistrationSummary => ({
  id: row.id as DeviceRegistrationId,
  code: row.code as DeviceRegistrationCode,
  state: row.state,
  createdAt: dayjs(row.created_at).timestamp(),
  expiresAt: dayjs(row.expires_at).timestamp(),
})

export const listRegistrations =
  (db: DrizzleDatabase) => async (): Promise<RegistrationSummary[]> => {
    try {
      const rows = await db
        .select({
          id: deviceRegistrationsTable.id,
          code: deviceRegistrationsTable.code,
          state: deviceRegistrationsTable.state,
          created_at: deviceRegistrationsTable.created_at,
          expires_at: deviceRegistrationsTable.expires_at,
        })
        .from(deviceRegistrationsTable)
        .orderBy(
          desc(deviceRegistrationsTable.created_at),
          desc(deviceRegistrationsTable.id),
        )

      return rows.map(toRegistrationSummary)
    } catch (error: unknown) {
      throw toRepositoryUnexpectedError(error)
    }
  }

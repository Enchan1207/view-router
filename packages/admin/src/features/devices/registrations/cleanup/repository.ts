import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { toRepositoryUnexpectedError } from '@view-router/database/lib/errors'
import { deviceRegistrationsTable } from '@view-router/database/tables/device-registrations'
import type { Timestamp } from '@view-router/foundation/date'
import { toDate } from '@view-router/foundation/date'
import { lte } from 'drizzle-orm'

export const deleteExpiredRegistrations =
  (db: DrizzleDatabase) =>
  async (now: Timestamp): Promise<number> => {
    try {
      const result = await db
        .delete(deviceRegistrationsTable)
        .where(lte(deviceRegistrationsTable.expires_at, toDate(now)))
        .run()

      return result.meta.changes
    } catch (error: unknown) {
      throw toRepositoryUnexpectedError(error)
    }
  }

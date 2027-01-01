import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { toRepositoryUnexpectedError } from '@view-router/database/lib/errors'
import { deviceRegistrationsTable } from '@view-router/database/tables/device-registrations'
import type { Timestamp } from '@view-router/foundation/date'
import { toDate } from '@view-router/foundation/date'
import { and, count, eq, gt } from 'drizzle-orm'

export const countPendingRegistrations =
  (db: DrizzleDatabase) =>
  async (now: Timestamp): Promise<number> => {
    try {
      const [summary] = await db
        .select({ pending: count() })
        .from(deviceRegistrationsTable)
        .where(
          and(
            eq(deviceRegistrationsTable.state, 'pending'),
            gt(deviceRegistrationsTable.expires_at, toDate(now)),
          ),
        )
      return summary?.pending ?? 0
    } catch (error: unknown) {
      throw toRepositoryUnexpectedError(error)
    }
  }

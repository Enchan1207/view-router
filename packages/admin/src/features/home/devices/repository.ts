import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { toRepositoryUnexpectedError } from '@view-router/database/lib/errors'
import { devicesTable } from '@view-router/database/tables/devices'
import { count, isNull, sql } from 'drizzle-orm'

type DeviceSummary = {
  totalCount: number
  unsubscribedCount: number
}

export const summarizeDevices =
  (db: DrizzleDatabase) => async (): Promise<DeviceSummary> => {
    try {
      const [summary] = await db
        .select({
          total: count(),
          unsubscribed:
            sql<number>`coalesce(sum(case when ${isNull(devicesTable.apns_token)} then 1 else 0 end), 0)`.mapWith(
              Number,
            ),
        })
        .from(devicesTable)
      return {
        totalCount: summary?.total ?? 0,
        unsubscribedCount: summary?.unsubscribed ?? 0,
      }
    } catch (error: unknown) {
      throw toRepositoryUnexpectedError(error)
    }
  }

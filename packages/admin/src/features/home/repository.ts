import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { toRepositoryUnexpectedError } from '@view-router/database/lib/errors'
import { deviceRegistrationsTable } from '@view-router/database/tables/device-registrations'
import { devicesTable } from '@view-router/database/tables/devices'
import { transactionsTable } from '@view-router/database/tables/transactions'
import type { Timestamp } from '@view-router/foundation/date'
import { dayjs, toDate } from '@view-router/foundation/date'
import { and, count, desc, eq, gt, isNull, sql } from 'drizzle-orm'

export const summarizeRegistrations =
  (db: DrizzleDatabase) => async (now: Timestamp) => {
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
      return { pending: summary?.pending ?? 0 }
    } catch (error: unknown) {
      throw toRepositoryUnexpectedError(error)
    }
  }

export const summarizeDevices = (db: DrizzleDatabase) => async () => {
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
      total: summary?.total ?? 0,
      unsubscribed: summary?.unsubscribed ?? 0,
    }
  } catch (error: unknown) {
    throw toRepositoryUnexpectedError(error)
  }
}

export const listRecentTransactions = (db: DrizzleDatabase) => async () => {
  try {
    const rows = await db
      .select({
        id: transactionsTable.id,
        usedAt: transactionsTable.used_at,
        merchantName: transactionsTable.merchant_name,
        amount: transactionsTable.amount,
      })
      .from(transactionsTable)
      .orderBy(desc(transactionsTable.used_at), desc(transactionsTable.id))
      .limit(5)
    return {
      items: rows.map((row) => ({
        id: row.id,
        used_at: dayjs(row.usedAt).timestamp(),
        merchant_name: row.merchantName,
        amount: row.amount,
      })),
    }
  } catch (error: unknown) {
    throw toRepositoryUnexpectedError(error)
  }
}

import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { toRepositoryUnexpectedError } from '@view-router/database/lib/errors'
import { transactionsTable } from '@view-router/database/tables/transactions'
import type { TransactionId } from '@view-router/domain/transaction'
import type { Timestamp } from '@view-router/foundation/date'
import { dayjs } from '@view-router/foundation/date'
import { desc } from 'drizzle-orm'

type RecentTransaction = {
  id: TransactionId
  usedAt: Timestamp
  merchantName: string
  amount: number
}

export const listRecentTransactions =
  (db: DrizzleDatabase) =>
  async (query: { limit: number }): Promise<RecentTransaction[]> => {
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
        .limit(query.limit)
      return rows.map((row) => ({
        id: row.id as TransactionId,
        usedAt: dayjs(row.usedAt).timestamp(),
        merchantName: row.merchantName,
        amount: row.amount,
      }))
    } catch (error: unknown) {
      throw toRepositoryUnexpectedError(error)
    }
  }

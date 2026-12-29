import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { toRepositoryUnexpectedError } from '@view-router/database/lib/errors'
import { transactionsTable } from '@view-router/database/tables/transactions'
import type { Transaction } from '@view-router/domain/transaction'
import { toDate } from '@view-router/foundation/date'

export const saveTransaction =
  (db: DrizzleDatabase) =>
  async (item: Transaction): Promise<Transaction> => {
    try {
      await db.insert(transactionsTable).values({
        id: item.id,
        used_at: toDate(item.usedAt),
        amount: item.amount,
        merchant_name: item.merchantName,
        created_at: toDate(item.createdAt),
      })

      return item
    } catch (error: unknown) {
      throw toRepositoryUnexpectedError(error)
    }
  }

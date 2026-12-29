import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { toRepositoryUnexpectedError } from '@view-router/database/lib/errors'
import { transactionsTable } from '@view-router/database/tables/transactions'
import type {
  Transaction,
  TransactionId,
} from '@view-router/domain/transaction'
import { dayjs } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import { eq } from 'drizzle-orm'

import { TransactionNotFoundError } from './errors'

type Row = typeof transactionsTable.$inferSelect
const toTransaction = (row: Row): Transaction => ({
  id: row.id as TransactionId,
  usedAt: dayjs(row.used_at).timestamp(),
  amount: row.amount,
  merchantName: row.merchant_name,
  createdAt: dayjs(row.created_at).timestamp(),
})

export const getTransaction =
  (db: DrizzleDatabase) =>
  async (
    id: TransactionId,
  ): Result.ResultAsync<Transaction, TransactionNotFoundError> => {
    try {
      const rows = await db
        .select()
        .from(transactionsTable)
        .where(eq(transactionsTable.id, id))
        .limit(1)
      const row = rows.at(0)
      if (row === undefined) {
        return Result.fail(
          new TransactionNotFoundError('利用記録が見つかりません', {
            cause: { id },
          }),
        )
      }
      return Result.succeed(toTransaction(row))
    } catch (error: unknown) {
      throw toRepositoryUnexpectedError(error)
    }
  }

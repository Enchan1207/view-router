import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { transactionsTable } from '@view-router/database/tables/transactions'
import type {
  Transaction,
  TransactionId,
} from '@view-router/domain/transaction'
import { dayjs } from '@view-router/foundation/date'
import { eq } from 'drizzle-orm'
import { toRepositoryUnexpectedError } from 'src/lib/errors/repository'

type Row = typeof transactionsTable.$inferSelect
const toTransaction = (row: Row): Transaction => ({
  id: row.id as TransactionId,
  usedAt: dayjs(row.used_at).timestamp(),
  amount: row.amount,
  merchantName: row.merchant_name,
  createdAt: dayjs(row.created_at).timestamp(),
})

export const findTransaction =
  (db: DrizzleDatabase) =>
  async (id: TransactionId): Promise<Transaction | undefined> => {
    try {
      const rows = await db
        .select()
        .from(transactionsTable)
        .where(eq(transactionsTable.id, id))
        .limit(1)
      const row = rows.at(0)
      return row === undefined ? undefined : toTransaction(row)
    } catch (error: unknown) {
      throw toRepositoryUnexpectedError(error)
    }
  }

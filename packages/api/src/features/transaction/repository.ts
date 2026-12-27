import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { transactionsTable } from '@view-router/database/tables/transactions'
import type {
  Transaction,
  TransactionId,
} from '@view-router/domain/transaction'
import { dayjs } from '@view-router/foundation/date'
import { and, desc, eq, gte, lt, or } from 'drizzle-orm'
import { toRepositoryUnexpectedError } from 'src/lib/errors/repository'

import type { TransactionQuery } from './workflow'

type Row = typeof transactionsTable.$inferSelect
const toTransaction = (row: Row): Transaction => ({
  id: row.id as TransactionId,
  usedAt: dayjs(row.used_at).timestamp(),
  amount: row.amount,
  merchantName: row.merchant_name,
  createdAt: dayjs(row.created_at).timestamp(),
})

export const listTransactions =
  (db: DrizzleDatabase) =>
  async (query: TransactionQuery): Promise<Transaction[]> => {
    try {
      const { from, until, cursor, limit } = query
      const cursorCondition =
        cursor === undefined
          ? undefined
          : or(
              lt(transactionsTable.used_at, new Date(cursor.usedAt)),
              and(
                eq(transactionsTable.used_at, new Date(cursor.usedAt)),
                lt(transactionsTable.id, cursor.id),
              ),
            )
      const conditions = and(
        from === undefined ? undefined : gte(transactionsTable.used_at, from),
        until === undefined ? undefined : lt(transactionsTable.used_at, until),
        cursorCondition,
      )
      const rows = await db
        .select()
        .from(transactionsTable)
        .where(conditions)
        .orderBy(desc(transactionsTable.used_at), desc(transactionsTable.id))
        .limit(limit)
      return rows.map(toTransaction)
    } catch (error: unknown) {
      throw toRepositoryUnexpectedError(error)
    }
  }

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

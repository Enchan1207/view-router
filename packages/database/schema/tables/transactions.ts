import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

import { timestamp } from '../common/timestamp'

export const transactionsTable = sqliteTable(
  'transactions',
  {
    id: text().primaryKey(),
    used_at: timestamp().notNull(),
    amount: integer().notNull(),
    merchant_name: text().notNull(),
    created_at: timestamp().notNull(),
  },
  (table) => [index('transactions_used_at_id_idx').on(table.used_at, table.id)],
)

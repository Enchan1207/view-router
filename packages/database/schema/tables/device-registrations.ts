import { sql } from 'drizzle-orm'
import { check, index, sqliteTable, text } from 'drizzle-orm/sqlite-core'

import { timestamp } from '../common/timestamp'

/** デバイス登録作業 */
export const deviceRegistrationsTable = sqliteTable(
  'device_registrations',
  {
    id: text().primaryKey(),

    state: text('state', {
      enum: ['pending', 'approved', 'consumed'],
    }).notNull(),
    code: text().unique().notNull(),
    token_hash: text().notNull(),
    expires_at: timestamp().notNull(),

    created_at: timestamp().notNull(),
    updated_at: timestamp().notNull(),
  },
  (table) => [
    index('idx_registration_expires_at').on(table.expires_at),
    check(
      'valid_state',
      sql`${table.state} IN ('pending', 'approved', 'consumed')`,
    ),
  ],
)

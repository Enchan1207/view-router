import { sqliteTable, text } from 'drizzle-orm/sqlite-core'

import { timestamp } from '../common/timestamp'

/** デバイス */
export const devicesTable = sqliteTable('devices', {
  id: text().primaryKey(),
  access_token_hash: text().unique().notNull(),
  apns_token: text(),

  created_at: timestamp().notNull(),
  updated_at: timestamp().notNull(),
})

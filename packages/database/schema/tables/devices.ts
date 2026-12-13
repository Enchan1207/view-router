import { sqliteTable, text } from 'drizzle-orm/sqlite-core'

import { timestamp } from '../common/timestamp'

/** デバイス */
export const devicesTable = sqliteTable('devices', {
  id: text().primaryKey(),

  created_at: timestamp().notNull(),
})

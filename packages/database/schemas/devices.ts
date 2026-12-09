import { sqliteTable, text } from 'drizzle-orm/sqlite-core'

// 仮置き
export const devicesTable = sqliteTable('devices', {
  id: text().primaryKey(),
})

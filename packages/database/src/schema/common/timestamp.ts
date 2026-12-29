import { integer } from 'drizzle-orm/sqlite-core'

export const timestamp = () => integer({ mode: 'timestamp_ms' })

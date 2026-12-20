import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { drizzle as createDrizzleInstance } from 'drizzle-orm/d1'
import { env } from 'hono/adapter'
import { createMiddleware } from 'hono/factory'

type Variables = {
  db: DrizzleDatabase
}

export const d1Database = createMiddleware<{
  Bindings: Env
  Variables: Variables
}>((c, next) => {
  const drizzleInstance = createDrizzleInstance(env(c).D1)
  c.set('db', drizzleInstance)

  return next()
})

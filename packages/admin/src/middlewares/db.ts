import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { drizzle } from 'drizzle-orm/d1'
import { env } from 'hono/adapter'
import { createMiddleware } from 'hono/factory'

type Variables = {
  db: DrizzleDatabase
}

export const d1Database = createMiddleware<{
  Bindings: Env
  Variables: Variables
}>((c, next) => {
  if ((c.get('db') as unknown) !== undefined) {
    return next()
  }

  const db = drizzle(env(c).D1)
  c.set('db', db)

  return next()
})

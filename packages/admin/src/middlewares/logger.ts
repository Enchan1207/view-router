import type { Logger } from '@view-router/foundation/logger'
import type { MiddlewareHandler } from 'hono'
import { env } from 'hono/adapter'
import { createConsoleLogger } from 'src/lib/logger'

type Variables = {
  logger: Logger
}

export const consoleLogger: MiddlewareHandler<{
  Bindings: Env
  Variables: Variables
}> = (c, next) => {
  if ((c.get('logger') as unknown) !== undefined) {
    return next()
  }

  const logger = createConsoleLogger(
    env(c).CLOUDFLARE_ENV === 'local'
      ? { lowestLevel: 'debug', format: 'text' }
      : { lowestLevel: 'info', format: 'structured' },
  )
  c.set('logger', logger)

  return next()
}

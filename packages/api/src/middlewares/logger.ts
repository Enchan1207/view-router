import type { Logger } from '@view-router/foundation/logger'
import type { MiddlewareHandler } from 'hono'
import { createConsoleLogger } from 'src/lib/logger'

type Variables = {
  logger: Logger
}

const isDevelopment = process.env['NODE_ENV'] === 'development'

const config: Parameters<typeof createConsoleLogger>[0] = isDevelopment
  ? {
      lowestLevel: 'info',
      format: 'text',
    }
  : {
      lowestLevel: 'warn',
      format: 'structured',
    }

export const consoleLogger: MiddlewareHandler<{ Variables: Variables }> = (
  c,
  next,
) => {
  if ((c.get('logger') as unknown) !== undefined) {
    return next()
  }

  const logger = createConsoleLogger(config)
  c.set('logger', logger)

  return next()
}

import type { Logger } from '@view-router/foundation/logger'
import type { MiddlewareHandler } from 'hono'

type Variables = {
  logger: Logger
}

export const consoleLogger: MiddlewareHandler<{ Variables: Variables }> = (
  c,
  next,
) => {
  if ((c.get('logger') as unknown) !== undefined) {
    return next()
  }

  // TODO

  return next()
}

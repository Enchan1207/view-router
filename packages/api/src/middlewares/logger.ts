import { getLogger } from '@logtape/logtape'
import type { Logger } from '@view-router/foundation/logger'
import type { MiddlewareHandler } from 'hono'

type Variables = {
  logger: Logger
}

export const createLogger =
  (...categories: string[]): MiddlewareHandler<{ Variables: Variables }> =>
  (c, next) => {
    if ((c.get('logger') as unknown) !== undefined) {
      return next()
    }

    const logTapeLogger = getLogger(['view-router', 'api', ...categories])

    const apiLogger: Logger = {
      debug: (message, options) => {
        logTapeLogger.debug(message, options)
      },
      info: (message, options) => {
        logTapeLogger.info(message, options)
      },
      warn: (message, options) => {
        logTapeLogger.warn(message, options)
      },
      error: (message, options) => {
        logTapeLogger.error(message, options)
      },
    }

    c.set('logger', apiLogger)

    return next()
  }

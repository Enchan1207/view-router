import type { Logger } from '@view-router/foundation/logger'
import { serializeError } from 'serialize-error'
import { match } from 'ts-pattern'

type LogLevel = keyof Logger

type LogFormat = 'text' | 'structured'

const logPriorities: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
}

export const createConsoleLogger = (config: {
  lowestLevel: LogLevel
  format: LogFormat
}): Logger => {
  const emitter =
    (level: LogLevel) =>
    (message: string, options?: Record<string, unknown>): void => {
      if (logPriorities[level] < logPriorities[config.lowestLevel]) {
        return
      }

      const payload = match(config.format)
        .with('structured', () => {
          try {
            const serialized = serializeError(
              { ...options, message },
              { useToJSON: false },
            )

            return [serialized]
          } catch {
            return options === undefined ? [message] : [message, options]
          }
        })
        .with('text', () =>
          options === undefined ? [message] : [message, options],
        )
        .exhaustive()

      console[level](...payload)
    }

  return {
    debug: emitter('debug'),
    info: emitter('info'),
    warn: emitter('warn'),
    error: emitter('error'),
  }
}

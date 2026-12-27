import type { Logger } from '@view-router/foundation/logger'
import { match } from 'ts-pattern'

type LogLevel = keyof Logger
type NonErrorLogLevel = Exclude<LogLevel, 'error'>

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
    (level: NonErrorLogLevel) =>
    (message: string, options?: Record<string, unknown>): void => {
      if (logPriorities[level] < logPriorities[config.lowestLevel]) {
        return
      }

      const payload = match(config.format)
        .with('structured', () => [
          {
            ...options,
            message,
          },
        ])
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
    error: (message, error) => {
      if (logPriorities.error < logPriorities[config.lowestLevel]) {
        return
      }

      // oxlint-disable-next-line no-console -- エラーをWorkersのconsoleに直接渡す
      console.error(message, error)
    },
  }
}

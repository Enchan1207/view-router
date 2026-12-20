import { configureSync, getConfig, getConsoleSink } from '@logtape/logtape'

export const configureLogger = () => {
  const config = getConfig()

  if (config !== null) {
    return
  }

  configureSync({
    sinks: {
      console: getConsoleSink(),
    },
    loggers: [
      {
        category: ['view-router'],
        lowestLevel: 'info',
        sinks: ['console'],
      },
      {
        category: ['logtape', 'meta'],
        lowestLevel: 'warning',
        sinks: ['console'],
      },
    ],
  })
}

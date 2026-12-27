import { afterEach, describe, expect, test, vi } from 'vitest'

import { createConsoleLogger } from './logger'

describe('createConsoleLogger', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  test.each(['text', 'structured'] as const)(
    '%s形式でもエラーをconsole.errorの第2引数に直接渡す',
    (format) => {
      const consoleError = vi.spyOn(console, 'error').mockReturnValue(undefined)
      const error = new Error('failure')
      const logger = createConsoleLogger({ lowestLevel: 'info', format })

      logger.error('処理に失敗しました', error)

      expect(consoleError).toHaveBeenCalledExactlyOnceWith(
        '処理に失敗しました',
        error,
      )
    },
  )
})

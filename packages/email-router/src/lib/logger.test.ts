import { afterEach, describe, expect, test, vi } from 'vitest'

import { createConsoleLogger } from './logger'

describe('createConsoleLogger', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe.each(['debug', 'info', 'warn', 'error'] as const)('%s', (level) => {
    test('構造化ログでは文脈内の例外詳細を出力する', () => {
      const output = vi.spyOn(console, level).mockReturnValue(undefined)
      const error = new Error('failure', { cause: { status: 503 } })
      const logger = createConsoleLogger({
        lowestLevel: 'debug',
        format: 'structured',
      })

      logger[level]('処理に失敗しました', {
        transactionId: 'transaction',
        error,
      })

      expect(output).toHaveBeenCalledExactlyOnceWith({
        message: '処理に失敗しました',
        transactionId: 'transaction',
        error: {
          name: 'Error',
          message: 'failure',
          stack: expect.any(String),
          cause: { status: 503 },
        },
      })
    })

    test('テキストログでは文脈をそのまま出力する', () => {
      const output = vi.spyOn(console, level).mockReturnValue(undefined)
      const options = { error: new Error('failure') }
      const logger = createConsoleLogger({
        lowestLevel: 'debug',
        format: 'text',
      })

      logger[level]('処理に失敗しました', options)

      expect(output).toHaveBeenCalledExactlyOnceWith(
        '処理に失敗しました',
        options,
      )
    })

    test('文脈なしで構造化ログを出力できる', () => {
      const output = vi.spyOn(console, level).mockReturnValue(undefined)
      const logger = createConsoleLogger({
        lowestLevel: 'debug',
        format: 'structured',
      })

      logger[level]('処理を開始しました')

      expect(output).toHaveBeenCalledExactlyOnceWith({
        message: '処理を開始しました',
      })
    })

    test('シリアライズに失敗したら元の文脈をそのまま出力する', () => {
      const output = vi.spyOn(console, level).mockReturnValue(undefined)
      const options = {
        error: Object.defineProperty({}, 'detail', {
          enumerable: true,
          get: () => {
            throw new Error('serialization failed')
          },
        }),
      }
      const logger = createConsoleLogger({
        lowestLevel: 'debug',
        format: 'structured',
      })

      logger[level]('処理に失敗しました', options)

      expect(output).toHaveBeenCalledExactlyOnceWith(
        '処理に失敗しました',
        options,
      )
    })
  })
})

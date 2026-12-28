import { DrizzleError, DrizzleQueryError } from 'drizzle-orm'
import { RepositoryUnexpectedError } from 'src/lib/errors/repository'
import { describe, expect, test } from 'vitest'

import { toRepositoryUnexpectedError } from './repository'

describe('toRepositoryUnexpectedError', () => {
  test('repositoryUnexpectedErrorはそのまま返すこと', () => {
    const error = new RepositoryUnexpectedError('更新対象が見つかりません')

    expect(toRepositoryUnexpectedError(error)).toBe(error)
  })

  describe('drizzleQueryError', () => {
    const query = 'update devices set apns_token = ? where id = ?'
    const error = new DrizzleQueryError(
      query,
      ['secret-apns-token', 'device-id'],
      new Error('secret-driver-error'),
    )
    const actual = toRepositoryUnexpectedError(error)

    test('repositoryUnexpectedErrorに変換すること', () => {
      expect(actual).toBeInstanceOf(RepositoryUnexpectedError)
    })

    test('固定の名前とクエリだけを引き継ぐこと', () => {
      expect(actual.cause).toStrictEqual({ name: 'DrizzleQueryError', query })
    })
  })

  const otherErrors: unknown[] = [
    new Error('DB接続に失敗しました'),
    new DrizzleError({ message: 'DB処理に失敗しました' }),
    { code: 'DB_ERROR' },
    'unknown error',
    null,
    undefined,
  ]

  test.each(otherErrors)('その他の例外を包むこと: %j', (error) => {
    expect(toRepositoryUnexpectedError(error)).toBeInstanceOf(
      RepositoryUnexpectedError,
    )
  })

  test.each(otherErrors)(
    'その他の例外はcauseにそのまま引き継ぐこと: %j',
    (error) => {
      expect(toRepositoryUnexpectedError(error).cause).toBe(error)
    },
  )
})

import { beforeAll, describe, expect, test } from 'vitest'

import { Result } from './result'

describe('Result.andThenPromise', () => {
  describe('成功値を受け取る場合', () => {
    let actual: Result.Result<number, string> | undefined

    beforeAll(async () => {
      actual = await Result.andThenPromise((value: number) =>
        Promise.resolve(value + 1),
      )(Result.succeed(1))
    })

    test('非同期処理の結果を成功値として返す', () => {
      expect(actual).toStrictEqual(Result.succeed(2))
    })
  })

  describe('非同期の失敗値を受け取る場合', () => {
    const calls: number[] = []
    let actual: Result.Result<number, string> | undefined

    beforeAll(async () => {
      actual = await Result.andThenPromise((value: number) => {
        calls.push(value)

        return Promise.resolve(value + 1)
      })(Promise.resolve(Result.fail('失敗')))
    })

    test('失敗値を引き継ぐ', () => {
      expect(actual).toStrictEqual(Result.fail('失敗'))
    })

    test('後続の処理を実行しない', () => {
      expect(calls).toHaveLength(0)
    })
  })

  describe('後続の処理が例外を投げる場合', () => {
    const failure = new TypeError('失敗')
    let actual: unknown

    beforeAll(async () => {
      try {
        await Result.andThenPromise((_value: number): Promise<number> => {
          throw failure
        })(Result.succeed(1))
      } catch (error: unknown) {
        actual = error
      }
    })

    test('Resultの失敗値へ変換せず例外を伝播する', () => {
      expect(actual).toBe(failure)
    })
  })

  describe('後続のPromiseが拒否された場合', () => {
    const failure = new TypeError('失敗')
    let actual: unknown

    beforeAll(async () => {
      try {
        await Result.andThenPromise((_value: number): Promise<number> =>
          Promise.reject(failure),
        )(Result.succeed(1))
      } catch (error: unknown) {
        actual = error
      }
    })

    test('Resultの失敗値へ変換せず拒否理由を伝播する', () => {
      expect(actual).toBe(failure)
    })
  })
})

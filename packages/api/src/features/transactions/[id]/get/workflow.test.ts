import type { Transaction } from '@view-router/domain/transaction'
import { createTransactionId } from '@view-router/domain/transaction'
import { dayjs } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import { assert, beforeAll, describe, expect, test } from 'vitest'

import { TransactionNotFoundError } from './errors'
import { createGetTransactionWorkflow } from './workflow'

describe('createGetTransactionWorkflow', () => {
  describe('正常系: 指定した利用記録が見つかる', () => {
    const now = dayjs('2026-12-26T00:00:00Z').timestamp()
    const transaction: Transaction = {
      id: createTransactionId(),
      usedAt: now,
      amount: 100,
      merchantName: '店舗',
      createdAt: now,
    }

    const workflow = createGetTransactionWorkflow({
      getTransaction: (id) =>
        Promise.resolve(
          id === transaction.id
            ? Result.succeed(transaction)
            : Result.fail(new TransactionNotFoundError()),
        ),
    })

    let actual: Awaited<ReturnType<typeof workflow>>

    beforeAll(async () => {
      actual = await workflow({
        input: {
          id: transaction.id,
        },
      })
    })

    test('取得した利用記録をイベントに含める', () => {
      assert(Result.isSuccess(actual))

      expect(actual.value).toStrictEqual({ transaction })
    })
  })

  describe('異常系: 利用記録が見つからない', () => {
    const workflow = createGetTransactionWorkflow({
      getTransaction: () =>
        Promise.resolve(Result.fail(new TransactionNotFoundError())),
    })

    let actual: Awaited<ReturnType<typeof workflow>>

    beforeAll(async () => {
      actual = await workflow({
        input: {
          id: createTransactionId(),
        },
      })
    })

    test('transactionNotFoundErrorを返す', () => {
      assert(Result.isFailure(actual))

      expect(actual.error).toBeInstanceOf(TransactionNotFoundError)
    })
  })
})

import type {
  Transaction,
  TransactionId,
} from '@view-router/domain/transaction'
import { createTransactionId } from '@view-router/domain/transaction'
import { dayjs } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import { assert, beforeAll, describe, expect, test } from 'vitest'

import { createCreateTransactionWorkflow } from './workflow'

describe('createCreateTransactionWorkflow', () => {
  const now = dayjs.utc('2026-12-29T09:00:00Z').timestamp()

  describe('正常系', () => {
    const savedId = createTransactionId()
    const saved: Transaction[] = []
    const published: TransactionId[] = []
    const steps: string[] = []
    const workflow = createCreateTransactionWorkflow({
      saveTransaction: (transaction) => {
        steps.push('save')
        saved.push(transaction)
        return Promise.resolve({ ...transaction, id: savedId })
      },
      publishNotification: (transactionId) => {
        steps.push('publish')
        published.push(transactionId)
        return Promise.resolve()
      },
    })
    let actual: Awaited<ReturnType<typeof workflow>>

    beforeAll(async () => {
      actual = await workflow({
        input: { merchantName: 'テスト店舗', amount: 1234 },
        context: { now },
      })
    })

    test('利用日時と作成日時を実行日時から補って保存する', () => {
      expect(saved).toStrictEqual([
        {
          id: expect.any(String),
          merchantName: 'テスト店舗',
          amount: 1234,
          usedAt: now,
          createdAt: now,
        },
      ])
    })

    test('保存完了後に保存結果のIDで通知を依頼する', () => {
      expect({ steps, published }).toStrictEqual({
        steps: ['save', 'publish'],
        published: [savedId],
      })
    })

    test('通知依頼の完了後に保存結果を返す', () => {
      assert(Result.isSuccess(actual))

      expect(actual.value).toStrictEqual({
        transaction: {
          id: savedId,
          merchantName: 'テスト店舗',
          amount: 1234,
          usedAt: now,
          createdAt: now,
        },
      })
    })
  })

  describe.each(['save', 'publish'] as const)('%sで失敗する', (stage) => {
    const failure = new Error('外部サービスを利用できません')
    const steps: string[] = []
    const workflow = createCreateTransactionWorkflow({
      saveTransaction: (transaction) => {
        steps.push('save')
        return stage === 'save'
          ? Promise.reject(failure)
          : Promise.resolve(transaction)
      },
      publishNotification: () => {
        steps.push('publish')
        return Promise.reject(failure)
      },
    })
    const expectedSteps = stage === 'save' ? ['save'] : ['save', 'publish']
    let actual: unknown

    beforeAll(async () => {
      try {
        await workflow({
          input: { merchantName: 'テスト店舗', amount: 1234 },
          context: { now },
        })
      } catch (error: unknown) {
        actual = error
      }
    })

    test('失敗を呼び出し元へ伝える', () => {
      expect(actual).toBe(failure)
    })

    test('失敗後の処理を実行しない', () => {
      expect(steps).toStrictEqual(expectedSteps)
    })
  })
})

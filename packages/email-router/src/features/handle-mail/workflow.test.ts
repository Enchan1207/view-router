import { TransactionExtractionError } from '@view-router/domain/email/errors'
import type {
  Transaction,
  TransactionId,
} from '@view-router/domain/transaction'
import { createTransactionId } from '@view-router/domain/transaction'
import { dayjs } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import { EmailParseError } from 'src/lib/mail-parser/errors'
import { assert, beforeAll, describe, expect, test } from 'vitest'

import { createHandleEmailWorkflow } from './workflow'

type WorkflowResult = Awaited<
  ReturnType<ReturnType<typeof createHandleEmailWorkflow>>
>

describe('createHandleEmailWorkflow', () => {
  const now = dayjs.utc('2026-12-28T05:00:00Z').timestamp()

  describe('正常系: 利用通知メール', () => {
    const savedTransactions: Transaction[] = []

    const workflow = createHandleEmailWorkflow({
      publishNotification: () => Promise.resolve(),
      parseMail: () =>
        Promise.resolve(
          Result.succeed({
            from: 'viewcard@mail.viewsnet.jp',
            subject: 'ご利用通知',
            body: [
              '・ 利用日時 \u3000：2026/12/28 12:34:56',
              '・ 利用金額 \u3000：1,234円',
              '・ 利用加盟店 ：テスト店舗',
            ].join('\n'),
          }),
        ),
      saveTransaction: (item) => {
        savedTransactions.push(item)
        return Promise.resolve({ ...item, merchantName: '保存後の店舗名' })
      },
    })

    const expected = {
      id: expect.any(String),
      usedAt: dayjs.utc('2026-12-28T03:34:56Z').timestamp(),
      amount: 1234,
      merchantName: 'テスト店舗',
      createdAt: now,
    }

    let actual: WorkflowResult

    beforeAll(async () => {
      actual = await workflow({
        input: { mailRaw: new ReadableStream<Uint8Array>() },
        context: { now },
      })
    })

    test('保存結果をイベントとして返すこと', () => {
      assert(Result.isSuccess(actual))

      expect(actual.value).toStrictEqual({
        transaction: {
          ...expected,
          merchantName: '保存後の店舗名',
        },
      })
    })

    test('取引履歴が1件保存されること', () => {
      expect(savedTransactions).toStrictEqual([expected])
    })
  })

  describe('異常系: 取引情報のないメール', () => {
    const savedTransactions: Transaction[] = []

    const workflow = createHandleEmailWorkflow({
      publishNotification: () => {
        throw new Error('通知対象がないため呼び出されない')
      },
      parseMail: () =>
        Promise.resolve(
          Result.succeed({
            from: 'viewcard@mail.viewsnet.jp',
            subject: 'こんにちは',
            body: 'これは取引通知ではありません',
          }),
        ),
      saveTransaction: (item) => {
        savedTransactions.push(item)
        return Promise.resolve(item)
      },
    })

    let actual: WorkflowResult

    beforeAll(async () => {
      actual = await workflow({
        input: { mailRaw: new ReadableStream<Uint8Array>() },
        context: { now },
      })
    })

    test('取引抽出エラーを返すこと', () => {
      assert.ok(Result.isFailure(actual))

      expect(actual.error).toBeInstanceOf(TransactionExtractionError)
    })

    test('取引履歴が保存されないこと', () => {
      expect(savedTransactions).toStrictEqual([])
    })
  })

  describe('異常系: メールとして解析できない入力', () => {
    const savedTransactions: Transaction[] = []
    const workflow = createHandleEmailWorkflow({
      publishNotification: () => {
        throw new Error('通知対象がないため呼び出されない')
      },
      parseMail: () =>
        Promise.resolve(
          Result.fail(new EmailParseError('メールを解析できません')),
        ),
      saveTransaction: (item) => {
        savedTransactions.push(item)
        return Promise.resolve(item)
      },
    })
    let actual: WorkflowResult

    beforeAll(async () => {
      actual = await workflow({
        input: { mailRaw: new ReadableStream<Uint8Array>() },
        context: { now },
      })
    })

    test('メール解析エラーを返すこと', () => {
      assert.ok(Result.isFailure(actual))

      expect(actual.error).toBeInstanceOf(EmailParseError)
    })

    test('取引履歴が保存されないこと', () => {
      expect(savedTransactions).toStrictEqual([])
    })
  })
})

describe('createHandleEmailWorkflowの通知依頼', () => {
  const now = dayjs.utc('2026-12-28T05:00:00Z').timestamp()

  describe.each(['success', 'save', 'publish'] as const)(
    '%sの場合',
    (stage) => {
      const failure = new Error('外部サービスを利用できません')
      const savedId = createTransactionId()
      const calls: TransactionId[] = []
      const steps: string[] = []
      const workflow = createHandleEmailWorkflow({
        parseMail: () =>
          Promise.resolve(
            Result.succeed({
              from: 'viewcard@mail.viewsnet.jp',
              subject: 'ご利用通知',
              body: [
                '・ 利用日時 \u3000：2026/12/28 12:34:56',
                '・ 利用金額 \u3000：1,234円',
                '・ 利用加盟店 ：テスト店舗',
              ].join('\n'),
            }),
          ),
        saveTransaction: (transaction) => {
          steps.push('save')
          return stage === 'save'
            ? Promise.reject(failure)
            : Promise.resolve({ ...transaction, id: savedId })
        },
        publishNotification: (transactionId) => {
          steps.push('publish')
          calls.push(transactionId)
          return stage === 'publish'
            ? Promise.reject(failure)
            : Promise.resolve()
        },
      })
      const expectedSteps = stage === 'save' ? ['save'] : ['save', 'publish']
      const expectedCalls = stage === 'save' ? [] : [savedId]
      const expectedError = stage === 'success' ? undefined : failure
      const expectedSuccess = stage === 'success'
      let succeeded = false
      let caught: unknown

      beforeAll(async () => {
        try {
          const actual = await workflow({
            input: { mailRaw: new ReadableStream<Uint8Array>() },
            context: { now },
          })
          succeeded = Result.isSuccess(actual)
        } catch (error: unknown) {
          caught = error
        }
      })

      test('保存完了後に通知を依頼し保存失敗時は依頼しない', () => {
        expect({ steps, calls }).toStrictEqual({
          steps: expectedSteps,
          calls: expectedCalls,
        })
      })

      test('保存または投入の失敗を呼び出し元へ伝える', () => {
        expect(caught).toBe(expectedError)
      })

      test('通知依頼まで完了したときだけ成功結果を返す', () => {
        expect(succeeded).toBe(expectedSuccess)
      })
    },
  )
})

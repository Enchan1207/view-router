import type { APNsToken, SubscribedDevice } from '@view-router/domain/device'
import { createDevice } from '@view-router/domain/device/logic'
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
      listAllSubscribedDevice: () => Promise.resolve([]),
      sendPushNotification: () => Promise.resolve([]),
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
        sent: [],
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
      listAllSubscribedDevice: () => Promise.resolve([]),
      sendPushNotification: () => {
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
      listAllSubscribedDevice: () => Promise.resolve([]),
      sendPushNotification: () => {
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

describe('createHandleEmailWorkflowの通知配信', () => {
  const now = dayjs.utc('2026-12-28T05:00:00Z').timestamp()

  describe.each(['受付成功あり', '受付成功なし'] as const)(
    '%sの場合',
    (outcome) => {
      const [first] = createDevice(now)
      const [second] = createDevice(now)
      const devices: SubscribedDevice[] = [
        { ...first, apnsToken: 'abcdef' as APNsToken },
        { ...second, apnsToken: '012345' as APNsToken },
      ]
      const savedId = createTransactionId()
      const sent =
        outcome === '受付成功あり'
          ? [{ deviceId: second.id, apnsId: 'accepted-012345' }]
          : []
      const calls: {
        transactionId: TransactionId
        destinations: SubscribedDevice[]
      }[] = []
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
          return Promise.resolve({ ...transaction, id: savedId })
        },
        listAllSubscribedDevice: () => {
          steps.push('list')
          return Promise.resolve(devices)
        },
        sendPushNotification: (props) => {
          steps.push('send')
          calls.push(props)
          return Promise.resolve(sent)
        },
      })
      let actual: WorkflowResult

      beforeAll(async () => {
        actual = await workflow({
          input: { mailRaw: new ReadableStream<Uint8Array>() },
          context: { now },
        })
      })

      test('保存後に宛先を取得して一括送信すること', () => {
        expect(steps).toStrictEqual(['save', 'list', 'send'])
      })

      test('保存された取引IDと取得した全宛先を一度だけ渡すこと', () => {
        expect(calls).toStrictEqual([
          { transactionId: savedId, destinations: devices },
        ])
      })

      test('通知の受付成功情報を取引とともに返すこと', () => {
        assert(Result.isSuccess(actual))

        expect(actual.value).toStrictEqual({
          transaction: expect.objectContaining({ id: savedId }),
          sent,
        })
      })
    },
  )

  describe.each(['save', 'list'] as const)(
    '%sで予期せぬエラーが起きる場合',
    (stage) => {
      const failure = new Error('外部サービスを利用できません')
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
            : Promise.resolve(transaction)
        },
        listAllSubscribedDevice: () => {
          steps.push('list')
          return Promise.reject(failure)
        },
        sendPushNotification: () => {
          steps.push('send')
          return Promise.reject(failure)
        },
      })
      const expectedSteps = ['save', 'list'].slice(
        0,
        ['save', 'list'].indexOf(stage) + 1,
      )
      let actual: unknown

      beforeAll(async () => {
        try {
          await workflow({
            input: { mailRaw: new ReadableStream<Uint8Array>() },
            context: { now },
          })
        } catch (error: unknown) {
          actual = error
        }
      })

      test('想定外のエラーを呼び出し元へ伝えること', () => {
        expect(actual).toBe(failure)
      })

      test('エラー後のステップを実行しないこと', () => {
        expect(steps).toStrictEqual(expectedSteps)
      })
    },
  )
})

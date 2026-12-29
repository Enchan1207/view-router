import type { SubscribedDevice } from '@view-router/domain/device'
import { TransactionIdSchema } from '@view-router/domain/transaction'
import { dayjs } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import * as v from 'valibot'
import { assert, beforeAll, describe, expect, test } from 'vitest'

import { createNotifyTransactionWorkflow } from './workflow'

describe('createNotifyTransactionWorkflow', () => {
  const transactionId = v.parse(
    TransactionIdSchema,
    'TRANSACTION_01ARZ3NDEKTSV4RRFFQ69G5FAV',
  )
  const devices: SubscribedDevice[] = [
    {
      id: 'DEVICE_01ARZ3NDEKTSV4RRFFQ69G5FAV' as SubscribedDevice['id'],
      accessTokenHash: 'hash' as SubscribedDevice['accessTokenHash'],
      apnsToken: 'token' as SubscribedDevice['apnsToken'],
      createdAt: dayjs.utc('2026-12-29').timestamp(),
      updatedAt: dayjs.utc('2026-12-29').timestamp(),
    },
  ]

  describe.each([
    { sent: 1, failed: 0, retryRequired: false },
    { sent: 0, failed: 1, retryRequired: true },
  ])('送信結果: %j', (expected) => {
    const calls: unknown[] = []
    const workflow = createNotifyTransactionWorkflow({
      listAllSubscribedDevice: () => {
        calls.push('list')
        return Promise.resolve(devices)
      },
      sendPushNotification: (props) => {
        calls.push(props)
        return Promise.resolve({
          sent: expected.sent,
          failed: expected.failed,
          retryRequired: expected.retryRequired,
        })
      },
    })
    let actual: Awaited<ReturnType<typeof workflow>>

    beforeAll(async () => {
      actual = await workflow({ input: { transactionId } })
    })

    test('宛先を取得してから取引IDとともに送信処理へ渡す', () => {
      expect(calls).toStrictEqual([
        'list',
        { transactionId, destinations: devices },
      ])
    })

    test('送信結果と再試行の要否を返す', () => {
      assert(Result.isSuccess(actual))

      expect(actual.value).toStrictEqual({
        transactionId,
        sent: expected.sent,
        failed: expected.failed,
        retryRequired: expected.retryRequired,
      })
    })
  })

  describe('宛先取得に失敗する', () => {
    const error = new Error('DB unavailable')
    let sent = false
    let actual: unknown

    beforeAll(async () => {
      const workflow = createNotifyTransactionWorkflow({
        listAllSubscribedDevice: () => Promise.reject(error),
        sendPushNotification: () => {
          sent = true
          return Promise.resolve({ sent: 0, failed: 0, retryRequired: false })
        },
      })
      try {
        await workflow({ input: { transactionId } })
      } catch (error_: unknown) {
        actual = error_
      }
    })

    test('例外を呼び出し元へ伝え送信しない', () => {
      expect({ error: actual, sent }).toStrictEqual({ error, sent: false })
    })
  })
})

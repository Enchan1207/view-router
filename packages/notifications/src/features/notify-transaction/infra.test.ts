import type { SubscribedDevice } from '@view-router/domain/device'
import { TransactionIdSchema } from '@view-router/domain/transaction'
import { dayjs } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import { APNsTokenExpiredError } from 'src/lib/push-notification-sender/errors'
import * as v from 'valibot'
import { beforeAll, describe, expect, test } from 'vitest'

import { sendPushNotification } from './infra'

describe('sendPushNotification', () => {
  const transactionId = v.parse(
    TransactionIdSchema,
    'TRANSACTION_01ARZ3NDEKTSV4RRFFQ69G5FAV',
  )
  const devices: SubscribedDevice[] = [
    'accepted',
    'expired',
    'unavailable',
  ].map((token) => ({
    id: token as SubscribedDevice['id'],
    accessTokenHash: 'hash' as SubscribedDevice['accessTokenHash'],
    apnsToken: token as SubscribedDevice['apnsToken'],
    createdAt: dayjs.utc('2026-12-29').timestamp(),
    updatedAt: dayjs.utc('2026-12-29').timestamp(),
  }))

  describe.each([
    {
      destinations: devices.slice(0, 1),
      expected: { sent: 1, failed: 0, retryRequired: false },
      errors: 0,
    },
    {
      destinations: devices.slice(0, 2),
      expected: { sent: 1, failed: 1, retryRequired: false },
      errors: 1,
    },
    {
      destinations: devices,
      expected: { sent: 1, failed: 2, retryRequired: true },
      errors: 2,
    },
    {
      destinations: [],
      expected: { sent: 0, failed: 0, retryRequired: false },
      errors: 0,
    },
  ])('宛先と結果: $expected', ({ destinations, expected, errors }) => {
    const errorCalls: unknown[] = []
    let actual: Awaited<ReturnType<ReturnType<typeof sendPushNotification>>>

    beforeAll(async () => {
      const send = sendPushNotification(
        (_id, token) => {
          if (token === 'expired') {
            return Promise.resolve(Result.fail(new APNsTokenExpiredError()))
          }
          if (token === 'unavailable') {
            return Promise.reject(new Error('unavailable'))
          }
          return Promise.resolve(Result.succeed({ apnsId: 'accepted-id' }))
        },
        {
          debug: () => undefined,
          info: () => undefined,
          warn: () => undefined,
          error: (...args) => {
            errorCalls.push(args)
          },
        },
      )
      actual = await send({ transactionId, destinations })
    })

    test('全宛先の結果を集計し一時的な失敗があるときだけ再試行する', () => {
      expect(actual).toStrictEqual(expected)
    })

    test('失敗をログに残す', () => {
      expect(errorCalls).toHaveLength(errors)
    })
  })
})

import { generateKeyPairSync } from 'node:crypto'

import { devicesTable } from '@view-router/database/tables/devices'
import { dayjs, toDate } from '@view-router/foundation/date'
import {
  createExecutionContext,
  createMessageBatch,
  getQueueResult,
} from 'cloudflare:test'
import { env } from 'cloudflare:workers'
import { drizzle } from 'drizzle-orm/d1'
import worker from 'src/index'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'

describe('通知Queue consumer', () => {
  const db = drizzle(env.D1)
  const transactionId = 'TRANSACTION_01ARZ3NDEKTSV4RRFFQ69G5FAV'
  const { privateKey } = generateKeyPairSync('ec', {
    namedCurve: 'prime256v1',
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
  })
  const bindings = { ...env, APNS_PRIVATE_KEY: privateKey }
  const now = dayjs.utc('2026-12-29').timestamp()

  describe.each([
    { status: 200, reason: '', retry: false },
    { status: 301, reason: '', retry: true },
    { status: 302, reason: '', retry: true },
    { status: 303, reason: '', retry: true },
    { status: 307, reason: '', retry: true },
    { status: 308, reason: '', retry: true },
    { status: 400, reason: 'BadDeviceToken', retry: false },
    { status: 403, reason: 'InvalidProviderToken', retry: false },
    { status: 410, reason: 'Unregistered', retry: false },
    { status: 429, reason: 'TooManyRequests', retry: true },
    { status: 500, reason: 'InternalServerError', retry: true },
    { status: 503, reason: 'ServiceUnavailable', retry: true },
    { status: 0, reason: 'NetworkError', retry: true },
  ])('aPNs応答: $status', ({ status, reason, retry }) => {
    const expected = {
      acks: retry ? ['invalid'] : ['invalid', 'valid'],
      retries: retry ? [{ msgId: 'valid' }] : [],
    }
    const requests: { url: unknown; body: unknown; redirect: unknown }[] = []
    let actual: Awaited<ReturnType<typeof getQueueResult>>

    beforeAll(async () => {
      vi.spyOn(console, 'error').mockReturnValue(undefined)
      vi.spyOn(console, 'warn').mockReturnValue(undefined)
      vi.spyOn(console, 'info').mockReturnValue(undefined)
      await db.delete(devicesTable)
      await db.insert(devicesTable).values([
        {
          id: 'subscribed',
          access_token_hash: 'hash-1',
          apns_token: 'test-token',
          created_at: toDate(now),
          updated_at: toDate(now),
        },
        {
          id: 'unsubscribed',
          access_token_hash: 'hash-2',
          apns_token: null,
          created_at: toDate(now),
          updated_at: toDate(now),
        },
      ])
      vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
        requests.push({ url, body: init?.body, redirect: init?.redirect })
        if (status === 0) {
          return Promise.reject(new Error('network unavailable'))
        }
        return Promise.resolve(
          Response.json(
            { reason },
            {
              status,
              headers: {
                'apns-id': 'test-apns-id',
                location: 'https://redirect.example.com',
              },
            },
          ),
        )
      })
      const batch = createMessageBatch('view-router-notifications-local', [
        { id: 'valid', timestamp: now, attempts: 1, body: { transactionId } },
        {
          id: 'invalid',
          timestamp: now,
          attempts: 1,
          body: { transactionId: 'invalid' },
        },
      ])
      await worker.queue(batch, bindings)
      actual = await getQueueResult(batch, createExecutionContext())
    })

    afterAll(() => {
      vi.restoreAllMocks()
    })

    test('メッセージごとにackとretryを決定する', () => {
      expect({
        acks: actual.explicitAcks.toSorted(),
        retries: actual.retryMessages,
      }).toStrictEqual(expected)
    })

    test('購読済みデバイスだけに既存形式の通知を送る', () => {
      expect(requests).toStrictEqual([
        {
          url: 'https://api.sandbox.push.apple.com/3/device/test-token',
          redirect: 'manual',
          body: JSON.stringify({
            aps: {
              alert: {
                title: 'VIEWカードの利用がありました',
                body: '詳細はアプリで確認できます',
              },
              'mutable-content': 1,
              sound: 'default',
            },
            transaction_id: transactionId,
          }),
        },
      ])
    })
  })

  describe('宛先なし', () => {
    let actual: Awaited<ReturnType<typeof getQueueResult>>
    let requests = 0

    beforeAll(async () => {
      vi.spyOn(console, 'error').mockReturnValue(undefined)
      vi.spyOn(console, 'warn').mockReturnValue(undefined)
      vi.spyOn(console, 'info').mockReturnValue(undefined)
      await db.delete(devicesTable)
      vi.spyOn(globalThis, 'fetch').mockImplementation(() => {
        requests += 1
        return Promise.reject(new Error('unexpected request'))
      })
      const batch = createMessageBatch('view-router-notifications-local', [
        { id: 'empty', timestamp: now, attempts: 1, body: { transactionId } },
      ])
      await worker.queue(batch, bindings)
      actual = await getQueueResult(batch, createExecutionContext())
    })

    afterAll(() => {
      vi.restoreAllMocks()
    })

    test('aPNsへ通信せずackする', () => {
      expect({
        requests,
        acks: actual.explicitAcks,
        retries: actual.retryMessages,
      }).toStrictEqual({ requests: 0, acks: ['empty'], retries: [] })
    })
  })

  describe('d1取得に失敗する', () => {
    let actual: Awaited<ReturnType<typeof getQueueResult>>

    beforeAll(async () => {
      await env.D1.exec('ALTER TABLE devices RENAME TO devices_unavailable')
      try {
        const batch = createMessageBatch('view-router-notifications-local', [
          {
            id: 'db-failure',
            timestamp: now,
            attempts: 1,
            body: { transactionId },
          },
        ])
        await worker.queue(batch, bindings)
        actual = await getQueueResult(batch, createExecutionContext())
      } finally {
        await env.D1.exec('ALTER TABLE devices_unavailable RENAME TO devices')
      }
    })

    test('メッセージの再試行を要求する', () => {
      expect(actual.retryMessages).toStrictEqual([{ msgId: 'db-failure' }])
    })
  })
})

import { devicesTable } from '@view-router/database/tables/devices'
import { transactionsTable } from '@view-router/database/tables/transactions'
import { createDevice } from '@view-router/domain/device/logic'
import { createTransactionId } from '@view-router/domain/transaction'
import { dayjs, toDate } from '@view-router/foundation/date'
import { env } from 'cloudflare:workers'
import { drizzle } from 'drizzle-orm/d1'
import { testClient } from 'hono/testing'
import app from 'src/index'
import { beforeAll, describe, expect, test } from 'vitest'

describe('利用記録 API', () => {
  const db = drizzle(env.D1)
  const client = testClient(app, env)
  const now = dayjs('2026-12-26T00:00:00Z')
  const [device, token] = createDevice(now.timestamp())
  const headers = { authorization: `Bearer ${token}` }
  const [firstId, secondId, olderId] = [
    createTransactionId(),
    createTransactionId(),
    createTransactionId(),
  ]
    .toSorted()
    .toReversed()
  if (
    firstId === undefined ||
    secondId === undefined ||
    olderId === undefined
  ) {
    throw new Error('利用記録の ID が不足しています')
  }

  beforeAll(async () => {
    await db.insert(devicesTable).values({
      id: device.id,
      access_token_hash: device.accessTokenHash,
      apns_token: null,
      created_at: toDate(device.createdAt),
      updated_at: toDate(device.updatedAt),
    })
    await db.insert(transactionsTable).values([
      {
        id: firstId,
        used_at: dayjs('2026-12-01T15:00:00Z').toDate(),
        amount: 100,
        merchant_name: '店舗',
        created_at: now.toDate(),
      },
      {
        id: secondId,
        used_at: dayjs('2026-12-01T15:00:00Z').toDate(),
        amount: 200,
        merchant_name: '店',
        created_at: now.toDate(),
      },
      {
        id: olderId,
        used_at: dayjs('2026-12-01T14:59:59Z').toDate(),
        amount: 300,
        merchant_name: '店舗',
        created_at: now.toDate(),
      },
    ])
  })

  describe('jSTの日付での絞り込みとページング', () => {
    let firstItem: unknown
    let firstStatus: number
    let firstIds: string[]
    let secondIds: string[]
    let nextCursor: string | null

    beforeAll(async () => {
      const first = await client.transactions.$get(
        { query: { from: '2026-12-02', to: '2026-12-02', limit: '1' } },
        { headers },
      )

      firstStatus = first.status
      const firstBody = await first.json()
      if (!('items' in firstBody) || firstBody.next_cursor === null) {
        throw new Error('次ページのある利用記録一覧が必要です')
      }
      firstItem = firstBody.items[0]
      firstIds = firstBody.items.map((item) => item.id)
      const second = await client.transactions.$get(
        {
          query: {
            from: '2026-12-02',
            to: '2026-12-02',
            limit: '1',
            cursor: firstBody.next_cursor,
          },
        },
        { headers },
      )
      const secondBody = await second.json()
      if (!('items' in secondBody)) {
        throw new Error('予期しないレスポンス')
      }
      secondIds = secondBody.items.map((item) => item.id)
      nextCursor = secondBody.next_cursor
    })

    test('200を返す', () => {
      expect(firstStatus).toBe(200)
    })

    test('項目を返す', () => {
      expect(firstItem).toStrictEqual({
        id: firstId,
        used_at: dayjs('2026-12-01T15:00:00Z').timestamp(),
        amount: 100,
        merchant_name: '店舗',
        created_at: now.timestamp(),
      })
    })

    test('開始日の午前0時の最新の記録を返す', () => {
      expect(firstIds).toStrictEqual([firstId])
    })

    test('同時刻の記録をページをまたいで取得する', () => {
      expect(secondIds).toStrictEqual([secondId])
    })

    test('最後のページには次のカーソルがない', () => {
      expect(nextCursor).toBeNull()
    })
  })

  describe.each([
    { from: '2026-12-03', to: '2026-12-02' },
    { from: '2026-02-29' },
    { to: '2026-04-31' },
    { from: 'invalid' },
    { cursor: 'invalid' },
    { cursor: btoa('not json') },
    { cursor: btoa('{}') },
    { cursor: btoa('null') },
  ])('不正なクエリ %j', (query) => {
    let status: number

    beforeAll(async () => {
      const response = await client.transactions.$get({ query }, { headers })
      status = response.status
    })

    test('400を返す', () => {
      expect(status).toBe(400)
    })
  })

  describe('未認証のリクエスト', () => {
    let status: number

    beforeAll(async () => {
      const response = await client.transactions.$get({ query: {} })
      status = response.status
    })

    test('401を返す', () => {
      expect(status).toBe(401)
    })
  })
})

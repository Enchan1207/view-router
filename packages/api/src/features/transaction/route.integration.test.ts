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
        used_at: new Date('2026-12-01T15:00:00Z'),
        amount: 100,
        merchant_name: '店舗',
        created_at: now.toDate(),
      },
      {
        id: secondId,
        used_at: new Date('2026-12-01T15:00:00Z'),
        amount: 200,
        merchant_name: '店',
        created_at: now.toDate(),
      },
      {
        id: olderId,
        used_at: new Date('2026-12-01T14:59:59Z'),
        amount: 300,
        merchant_name: '店舗',
        created_at: now.toDate(),
      },
    ])
  })

  test('JSTの日付で絞り込み、同時刻の記録をページをまたいで取得できる', async () => {
    const first = await client.transactions.$get(
      { query: { from: '2026-12-02', to: '2026-12-02', limit: '1' } },
      { headers },
    )
    expect(first.status).toBe(200)
    const firstBody = await first.json()
    if (!('items' in firstBody)) {
      throw new Error('予期しないレスポンス')
    }
    expect(firstBody.items.map((item) => item.id)).toEqual([firstId])
    if (firstBody.nextCursor === null) {
      throw new Error('次ページがありません')
    }
    const second = await client.transactions.$get(
      {
        query: {
          from: '2026-12-02',
          to: '2026-12-02',
          limit: '1',
          cursor: firstBody.nextCursor,
        },
      },
      { headers },
    )
    const secondBody = await second.json()
    if (!('items' in secondBody)) {
      throw new Error('予期しないレスポンス')
    }
    expect(secondBody.items.map((item) => item.id)).toEqual([secondId])
    expect(secondBody.nextCursor).toBeNull()
  })

  test('認証済み端末が単件を取得し、存在しない ID では 404', async () => {
    const response = await client.transactions[':id'].$get(
      { param: { id: firstId } },
      { headers },
    )
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body).toMatchObject({ id: firstId, amount: 100 })
    const missing = await client.transactions[':id'].$get(
      { param: { id: createTransactionId() } },
      { headers },
    )
    expect(missing.status).toBe(404)
    const unauthorized = await client.transactions.$get({ query: {} })
    expect(unauthorized.status).toBe(401)
  })

  test('逆転した期間と不正なカーソルを拒否する', async () => {
    const invalidRange = await client.transactions.$get(
      { query: { from: '2026-12-03', to: '2026-12-02' } },
      { headers },
    )
    expect(invalidRange.status).toBe(400)
    const invalidCursor = await client.transactions.$get(
      { query: { cursor: 'invalid' } },
      { headers },
    )
    expect(invalidCursor.status).toBe(400)
  })
})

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

describe('利用記録単件 API', () => {
  const db = drizzle(env.D1)
  const client = testClient(app, env)
  const now = dayjs('2026-12-26T00:00:00Z')
  const [device, token] = createDevice(now.timestamp())
  const headers = { authorization: `Bearer ${token}` }
  const id = createTransactionId()

  beforeAll(async () => {
    await db.insert(devicesTable).values({
      id: device.id,
      access_token_hash: device.accessTokenHash,
      apns_token: null,
      created_at: toDate(device.createdAt),
      updated_at: toDate(device.updatedAt),
    })
    await db.insert(transactionsTable).values({
      id,
      used_at: dayjs('2026-12-01T15:00:00Z').toDate(),
      amount: 100,
      merchant_name: '店舗',
      created_at: now.toDate(),
    })
  })

  test('認証済み端末が単件を取得し、存在しない ID では 404', async () => {
    const response = await client.transactions[':id'].$get(
      { param: { id } },
      { headers },
    )
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body).toMatchObject({ id, amount: 100 })
    const missing = await client.transactions[':id'].$get(
      { param: { id: createTransactionId() } },
      { headers },
    )
    expect(missing.status).toBe(404)
    const unauthorized = await client.transactions[':id'].$get({
      param: { id },
    })
    expect(unauthorized.status).toBe(401)
  })
})

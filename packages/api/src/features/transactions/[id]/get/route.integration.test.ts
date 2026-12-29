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

  describe('認証済み端末による取得', () => {
    let status: number
    let body: unknown

    beforeAll(async () => {
      const response = await client.transactions[':id'].$get(
        { param: { id } },
        { headers },
      )
      status = response.status
      body = await response.json()
    })

    test('200を返す', () => {
      expect(status).toBe(200)
    })

    test('項目を返す', () => {
      expect(body).toStrictEqual({
        id,
        used_at: dayjs('2026-12-01T15:00:00Z').timestamp(),
        amount: 100,
        merchant_name: '店舗',
        created_at: now.timestamp(),
      })
    })
  })

  describe('存在しないID', () => {
    let status: number

    beforeAll(async () => {
      const response = await client.transactions[':id'].$get(
        { param: { id: createTransactionId() } },
        { headers },
      )
      status = response.status
    })

    test('404を返す', () => {
      expect(status).toBe(404)
    })
  })

  describe('未認証のリクエスト', () => {
    let status: number

    beforeAll(async () => {
      const response = await client.transactions[':id'].$get({ param: { id } })
      status = response.status
    })

    test('401を返す', () => {
      expect(status).toBe(401)
    })
  })
})

import { devicesTable } from '@view-router/database/tables/devices'
import { createDevice } from '@view-router/domain/device/logic'
import { dayjs, toDate } from '@view-router/foundation/date'
import { env } from 'cloudflare:workers'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { testClient } from 'hono/testing'
import app from 'src/index'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'

describe('pUT /device/apns-token', () => {
  const now = dayjs('2026-08-08T12:34:56')
  const db = drizzle(env.D1)
  const client = testClient(app, env)
  const [device, accessToken] = createDevice(
    now.subtract(1, 'minute').timestamp(),
  )
  const [anotherDevice] = createDevice(now.subtract(1, 'minute').timestamp())
  const headers = { authorization: `Bearer ${accessToken}` }

  beforeAll(async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(now.toDate())

    await db.insert(devicesTable).values(
      [device, anotherDevice].map((entry) => ({
        id: entry.id,
        access_token_hash: entry.accessTokenHash,
        apns_token: entry.apnsToken,
        created_at: toDate(entry.createdAt),
        updated_at: toDate(entry.updatedAt),
      })),
    )
  })

  afterAll(() => {
    vi.useRealTimers()
  })

  describe('正常系: トークンを登録・再登録する', () => {
    const put = client.device['apns-token'].$put
    const next = now.add(1, 'minute')
    let first: Awaited<ReturnType<typeof put>>
    let second: Awaited<ReturnType<typeof put>>
    let firstStored: (typeof devicesTable.$inferSelect)[]
    let stored: (typeof devicesTable.$inferSelect)[]
    let untouched: (typeof devicesTable.$inferSelect)[]

    beforeAll(async () => {
      first = await put({ json: { token: 'abcdef' } }, { headers })
      firstStored = await db
        .select()
        .from(devicesTable)
        .where(eq(devicesTable.id, device.id))

      vi.setSystemTime(next.toDate())
      second = await put({ json: { token: '0123456789' } }, { headers })
      stored = await db
        .select()
        .from(devicesTable)
        .where(eq(devicesTable.id, device.id))
      untouched = await db
        .select()
        .from(devicesTable)
        .where(eq(devicesTable.id, anotherDevice.id))
    })

    test('初回登録時に204を返すこと', () => {
      expect(first.status).toBe(204)
    })

    test('初回のトークンを保存すること', () => {
      expect(firstStored.at(0)?.apns_token).toBe('abcdef')
    })

    test('再登録時に204を返すこと', () => {
      expect(second.status).toBe(204)
    })

    test('再登録したトークンと更新日時を保存すること', () => {
      expect(stored.at(0)).toStrictEqual({
        id: device.id,
        access_token_hash: device.accessTokenHash,
        apns_token: '0123456789',
        created_at: toDate(device.createdAt),
        updated_at: next.toDate(),
      })
    })

    test('別のデバイスのトークンを変更しないこと', () => {
      expect(untouched.at(0)?.apns_token).toBeNull()
    })
  })

  test.each([{}, { authorization: 'Bearer unknown-token' }] as Record<
    string,
    string
  >[])('認証に失敗すると401が返ること: %j', async (invalidHeaders) => {
    const response = await client.device['apns-token'].$put(
      { json: { token: 'abcdef' } },
      { headers: invalidHeaders },
    )

    expect(response.status).toBe(401)
  })

  test('不正なAPNsトークンには400が返ること', async () => {
    const response = await client.device['apns-token'].$put(
      { json: { token: 'not-hex' } },
      { headers },
    )

    expect(response.status).toBe(400)
  })
})

import { devicesTable } from '@view-router/database/tables/devices'
import { createDevice } from '@view-router/domain/device/logic'
import { dayjs, toDate } from '@view-router/foundation/date'
import { env } from 'cloudflare:workers'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { testClient } from 'hono/testing'
import app from 'src/index'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'

describe('PUT /device/apns-token', () => {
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

  test('認証済みデバイスのトークンを登録・再登録できること', async () => {
    const put = client.device['apns-token'].$put
    const first = await put({ json: { token: 'abcdef' } }, { headers })
    expect(first.status).toBe(204)

    const firstStored = await db
      .select()
      .from(devicesTable)
      .where(eq(devicesTable.id, device.id))
    expect(firstStored.at(0)?.apns_token).toBe('abcdef')

    const next = now.add(1, 'minute')
    vi.setSystemTime(next.toDate())
    const second = await put({ json: { token: '0123456789' } }, { headers })
    expect(second.status).toBe(204)

    const stored = await db
      .select()
      .from(devicesTable)
      .where(eq(devicesTable.id, device.id))
    expect(stored.at(0)).toStrictEqual({
      id: device.id,
      access_token_hash: device.accessTokenHash,
      apns_token: '0123456789',
      created_at: toDate(device.createdAt),
      updated_at: next.toDate(),
    })

    const untouched = await db
      .select()
      .from(devicesTable)
      .where(eq(devicesTable.id, anotherDevice.id))
    expect(untouched.at(0)?.apns_token).toBeNull()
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

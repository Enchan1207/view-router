import { devicesTable } from '@view-router/database/tables/devices'
import { createDevice } from '@view-router/domain/device/logic'
import { dayjs, toDate } from '@view-router/foundation/date'
import { env } from 'cloudflare:workers'
import { drizzle } from 'drizzle-orm/d1'
import { testClient } from 'hono/testing'
import app from 'src/index'
import { beforeAll, describe, expect, test } from 'vitest'

describe('gET /device', () => {
  const db = drizzle(env.D1)
  const client = testClient(app, env)
  const now = dayjs('2026-12-26T00:00:00Z')
  const fixtures = [false, true].map((registered) => {
    const [device, token] = createDevice(now.timestamp())
    return { device, token, registered }
  })

  beforeAll(async () => {
    await db.insert(devicesTable).values(
      fixtures.map(({ device, registered }) => ({
        id: device.id,
        access_token_hash: device.accessTokenHash,
        apns_token: registered ? 'abcdef' : null,
        created_at: toDate(device.createdAt),
        updated_at: toDate(device.updatedAt),
      })),
    )
  })

  test.each(fixtures)(
    '認証済みデバイス自身の情報を返すこと (APNsトークン登録済み: $registered)',
    async ({ device, token, registered }) => {
      const response = await client.device.$get(
        {},
        { headers: { authorization: `Bearer ${token}` } },
      )

      expect({
        status: response.status,
        body: await response.json(),
      }).toStrictEqual({
        status: 200,
        body: {
          id: device.id,
          created_at: device.createdAt,
          apns_token_registered: registered,
        },
      })
    },
  )

  test('未認証のリクエストは401を返すこと', async () => {
    const response = await client.device.$get()

    expect(response.status).toBe(401)
  })
})

import { deviceRegistrationsTable } from '@view-router/database/tables/device-registrations'
import type { DeviceRegistrationToken } from '@view-router/domain/device-registration'
import { hashDeviceRegistrationToken } from '@view-router/domain/device-registration/logic'
import { dayjs, toDate } from '@view-router/foundation/date'
import { env } from 'cloudflare:workers'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import type { InferResponseType } from 'hono'
import { testClient } from 'hono/testing'
import app from 'src/index'
import { afterAll, assert, beforeAll, describe, expect, test, vi } from 'vitest'

describe('POST /registration', () => {
  describe('正常系', () => {
    const now = dayjs('2026-08-08T12:34:56')
    const db = drizzle(env.D1)
    const client = testClient(app, env)

    let actual: Awaited<ReturnType<typeof client.registration.$post>>
    let body: InferResponseType<typeof client.registration.$post>
    let tokenHash: string | undefined = undefined

    beforeAll(async () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(now.toDate())

      actual = await client.registration.$post()

      body = await actual.json()
      tokenHash = hashDeviceRegistrationToken(
        body.registration.token as DeviceRegistrationToken,
      )
    })

    afterAll(async () => {
      vi.useRealTimers()

      if (tokenHash !== undefined) {
        await db
          .delete(deviceRegistrationsTable)
          .where(eq(deviceRegistrationsTable.token_hash, tokenHash))
      }
    })

    test('201が返ること', () => {
      expect(actual.status).toBe(201)
    })

    test('登録インスタンスが作成されること', async () => {
      assert(tokenHash !== undefined)

      const stored = await db
        .select()
        .from(deviceRegistrationsTable)
        .where(eq(deviceRegistrationsTable.token_hash, tokenHash))

      expect(stored).toStrictEqual([
        {
          id: expect.any(String) as unknown,
          state: 'pending',
          code: body.registration.code,
          token_hash: tokenHash,
          expires_at: toDate(body.expires_at),
          created_at: now.toDate(),
          updated_at: now.toDate(),
        },
      ])
    })
  })
})

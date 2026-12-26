import { deviceRegistrationsTable } from '@view-router/database/tables/device-registrations'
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

    let response: Awaited<ReturnType<typeof client.registration.$post>>
    let actual: InferResponseType<typeof client.registration.$post, 201>

    beforeAll(async () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(now.toDate())

      response = await client.registration.$post()
    })

    afterAll(() => {
      vi.useRealTimers()
    })

    test('201が返ること', () => {
      expect(response.status).toBe(201)
    })

    test('レスポンスがキャッシュされないこと', () => {
      expect(response.headers.get('Cache-Control')).toBe('no-store')
    })

    test('デバイス登録レスポンスが返ること', async () => {
      assert(response.ok)
      actual = await response.json()

      expect(actual).toStrictEqual({
        expires_at: now.add(10, 'minute').timestamp(),
        registration: {
          token: expect.any(String),
          code: expect.any(String),
        },
      })
    })

    test('登録インスタンスが作成されること', async () => {
      const stored = await db
        .select()
        .from(deviceRegistrationsTable)
        .where(eq(deviceRegistrationsTable.code, actual.registration.code))

      expect(stored).toStrictEqual([
        {
          id: expect.any(String) as unknown,
          state: 'pending',
          code: actual.registration.code,
          token_hash: expect.any(String),
          expires_at: toDate(actual.expires_at),
          created_at: now.toDate(),
          updated_at: now.toDate(),
        },
      ])
    })
  })
})

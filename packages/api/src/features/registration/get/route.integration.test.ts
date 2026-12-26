import { deviceRegistrationsTable } from '@view-router/database/tables/device-registrations'
import { provisionDeviceRegistration } from '@view-router/domain/device-registration/logic'
import { dayjs, toDate } from '@view-router/foundation/date'
import { env } from 'cloudflare:workers'
import { drizzle } from 'drizzle-orm/d1'
import { testClient } from 'hono/testing'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'

import app from './route'

describe('GET /registration', () => {
  const now = dayjs('2026-08-08T12:34:56')
  const db = drizzle(env.D1)
  const client = testClient(app, env)

  beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(now.toDate())
  })

  afterAll(() => {
    vi.useRealTimers()
  })

  describe('正常系: 登録待ち', () => {
    const [registration, token] = provisionDeviceRegistration(now.timestamp())
    let response: Awaited<ReturnType<typeof client.index.$get>>

    beforeAll(async () => {
      await db.insert(deviceRegistrationsTable).values({
        id: registration.id,
        state: 'pending',
        code: registration.code,
        token_hash: registration.tokenHash,
        expires_at: toDate(registration.expiresAt),
        created_at: toDate(registration.createdAt),
        updated_at: toDate(registration.updatedAt),
      })

      response = await client.index.$get({
        header: { authorization: `bearer ${token}` },
      })
    })

    test('200が返ること', () => {
      expect(response.status).toBe(200)
    })

    test('デバイス登録レスポンスが返ること', async () => {
      const body = await response.json()
      expect(body).toStrictEqual({
        state: 'pending',
        code: registration.code,
        expires_at: registration.expiresAt,
      })
    })
  })

  describe('正常系: 承認済み', () => {
    const [registration, token] = provisionDeviceRegistration(now.timestamp())
    let response: Awaited<ReturnType<typeof client.index.$get>>

    beforeAll(async () => {
      await db.insert(deviceRegistrationsTable).values({
        id: registration.id,
        state: 'approved',
        code: registration.code,
        token_hash: registration.tokenHash,
        expires_at: toDate(registration.expiresAt),
        created_at: toDate(registration.createdAt),
        updated_at: toDate(registration.updatedAt),
      })

      response = await client.index.$get({
        header: { authorization: `Bearer ${token}` },
      })
    })

    test('200が返ること', () => {
      expect(response.status).toBe(200)
    })

    test('デバイス登録レスポンスが返ること', async () => {
      const body = await response.json()
      expect(body).toStrictEqual({
        state: 'approved',
        code: registration.code,
        expires_at: registration.expiresAt,
      })
    })
  })

  describe('異常系: 消費済み', () => {
    const [registration, token] = provisionDeviceRegistration(now.timestamp())
    let response: Awaited<ReturnType<typeof client.index.$get>>

    beforeAll(async () => {
      await db.insert(deviceRegistrationsTable).values({
        id: registration.id,
        state: 'consumed',
        code: registration.code,
        token_hash: registration.tokenHash,
        expires_at: toDate(registration.expiresAt),
        created_at: toDate(registration.createdAt),
        updated_at: toDate(registration.updatedAt),
      })

      response = await client.index.$get({
        header: { authorization: `Bearer ${token}` },
      })
    })

    test('404が返ること', () => {
      expect(response.status).toBe(404)
    })
  })

  describe('異常系: 存在しない', () => {
    let response: Awaited<ReturnType<typeof client.index.$get>>

    beforeAll(async () => {
      response = await client.index.$get({
        header: { authorization: 'Bearer unknown-token' },
      })
    })

    test('404が返ること', () => {
      expect(response.status).toBe(404)
    })
  })

  describe('異常系: 期限切れ', () => {
    const [registration, token] = provisionDeviceRegistration(now.timestamp())
    let response: Awaited<ReturnType<typeof client.index.$get>>

    beforeAll(async () => {
      await db.insert(deviceRegistrationsTable).values({
        id: registration.id,
        state: 'pending',
        code: registration.code,
        token_hash: registration.tokenHash,
        expires_at: now.subtract(1, 'minute').toDate(),
        created_at: toDate(registration.createdAt),
        updated_at: toDate(registration.updatedAt),
      })

      response = await client.index.$get({
        header: { authorization: `Bearer ${token}` },
      })
    })

    test('404が返ること', () => {
      expect(response.status).toBe(404)
    })
  })

  describe('異常系: Authorizationヘッダが不正', () => {
    const [registration, token] = provisionDeviceRegistration(now.timestamp())

    beforeAll(async () => {
      await db.insert(deviceRegistrationsTable).values({
        id: registration.id,
        state: 'approved',
        code: registration.code,
        token_hash: registration.tokenHash,
        expires_at: toDate(registration.expiresAt),
        created_at: toDate(registration.createdAt),
        updated_at: toDate(registration.updatedAt),
      })
    })

    test('クエリパラメータのみでは400が返ること', async () => {
      const response = await app.request(
        `/?token=${token}`,
        { method: 'GET' },
        env,
      )

      expect(response.status).toBe(400)
      expect(await response.json()).toStrictEqual({ message: 'Bad Request' })
    })

    test.each(['Basic token', 'Bearer', 'Bearer token extra', 'token'])(
      'Authorization: %s の場合に400が返ること',
      async (authorization) => {
        const response = await client.index.$get({ header: { authorization } })

        expect(response.status).toBe(400)
        expect(await response.json()).toStrictEqual({ message: 'Bad Request' })
      },
    )
  })
})

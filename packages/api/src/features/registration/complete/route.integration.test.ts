import { deviceRegistrationsTable } from '@view-router/database/tables/device-registrations'
import { devicesTable } from '@view-router/database/tables/devices'
import { hashDeviceAccessToken } from '@view-router/domain/device/logic'
import { provisionDeviceRegistration } from '@view-router/domain/device-registration/logic'
import { dayjs, toDate } from '@view-router/foundation/date'
import { env } from 'cloudflare:workers'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import type { InferResponseType } from 'hono'
import { testClient } from 'hono/testing'
import * as registrationRepository from 'src/repositories/device-registration'
import { afterAll, assert, beforeAll, describe, expect, test, vi } from 'vitest'

import app from './route'

describe('POST /registration/complete', () => {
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

  describe('正常系: 承認済み', () => {
    const [registration, token] = provisionDeviceRegistration(now.timestamp())

    let response: Awaited<ReturnType<typeof client.index.$post>>
    let body: InferResponseType<typeof client.index.$post, 201>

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

      response = await client.index.$post({
        header: { authorization: `Bearer ${token}` },
      })
      assert(response.ok)
      body = await response.json()
    })

    test('201が返ること', () => {
      expect(response.status).toBe(201)
    })

    test('device_idと新しいaccess_tokenが返ること', () => {
      expect(body).toStrictEqual({
        device_id: expect.any(String),
        access_token: expect.stringMatching(/^[A-Za-z0-9_-]{43}$/u),
      })
      expect(body.access_token).not.toBe(token)
    })

    test('device_idに対応するデバイスのハッシュがaccess_tokenと一致すること', async () => {
      const devices = await db
        .select()
        .from(devicesTable)
        .where(eq(devicesTable.id, body.device_id))

      expect(devices).toHaveLength(1)
      expect(devices.at(0)?.access_token_hash).toBe(
        hashDeviceAccessToken(body.access_token),
      )
      expect(devices.at(0)?.access_token_hash).not.toBe(body.access_token)
    })

    test('対象の登録がconsumedになっていること', async () => {
      const registrations = await db
        .select()
        .from(deviceRegistrationsTable)
        .where(eq(deviceRegistrationsTable.id, registration.id))

      expect(registrations.at(0)?.state).toBe('consumed')
    })

    test('同じ登録トークンを再利用してもデバイスやトークンを追加しないこと', async () => {
      const deviceCount = await db.$count(devicesTable)

      const replay = await client.index.$post({
        header: { authorization: `Bearer ${token}` },
      })

      expect(replay.status).toBe(404)
      expect(await replay.json()).toStrictEqual({ message: 'Not Found' })
      expect(await db.$count(devicesTable)).toBe(deviceCount)
    })
  })

  describe('異常系: 登録待ち', () => {
    const [registration, token] = provisionDeviceRegistration(now.timestamp())

    let response: Awaited<ReturnType<typeof client.index.$post>>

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

      response = await client.index.$post({
        header: { authorization: `Bearer ${token}` },
      })
    })

    test('409が返ること', () => {
      expect(response.status).toBe(409)
    })
  })

  describe('異常系: 存在しない', () => {
    let response: Awaited<ReturnType<typeof client.index.$post>>

    beforeAll(async () => {
      response = await client.index.$post({
        header: { authorization: 'Bearer unknown-token' },
      })
    })

    test('404が返ること', () => {
      expect(response.status).toBe(404)
    })
  })

  describe('異常系: 消費済み', () => {
    const [registration, token] = provisionDeviceRegistration(now.timestamp())
    let response: Awaited<ReturnType<typeof client.index.$post>>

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

      response = await client.index.$post({
        header: { authorization: `Bearer ${token}` },
      })
    })

    test('404が返ること', () => {
      expect(response.status).toBe(404)
    })
  })

  describe.each([
    {
      name: '期限切れ',
      expiresAt: now.subtract(1, 'minute'),
    },
    {
      name: '有効期限が現在時刻と一致する',
      expiresAt: now,
    },
  ])('異常系: $name', ({ expiresAt }) => {
    const [registration, token] = provisionDeviceRegistration(now.timestamp())
    let response: Awaited<ReturnType<typeof client.index.$post>>

    beforeAll(async () => {
      await db.insert(deviceRegistrationsTable).values({
        id: registration.id,
        state: 'approved',
        code: registration.code,
        token_hash: registration.tokenHash,
        expires_at: expiresAt.toDate(),
        created_at: toDate(registration.createdAt),
        updated_at: toDate(registration.updatedAt),
      })

      response = await client.index.$post({
        header: { authorization: `Bearer ${token}` },
      })
    })

    test('404が返ること', () => {
      expect(response.status).toBe(404)
    })
  })

  describe('異常系: 完了処理が競合する', () => {
    const [registration, token] = provisionDeviceRegistration(now.timestamp())
    let response: Awaited<ReturnType<typeof client.index.$post>>
    let deviceCountBefore: number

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

      deviceCountBefore = await db.$count(devicesTable)

      const findDeviceRegistration =
        registrationRepository.findDeviceRegistrationByTokenHash(db)
      const spy = vi
        .spyOn(registrationRepository, 'findDeviceRegistrationByTokenHash')
        .mockImplementationOnce(() => async (tokenHash) => {
          const found = await findDeviceRegistration(tokenHash)

          // 取得後、完了処理の保存前に別の処理が登録を消費した状態を再現する
          await db
            .update(deviceRegistrationsTable)
            .set({ state: 'consumed' })
            .where(eq(deviceRegistrationsTable.id, registration.id))

          return found
        })

      try {
        response = await client.index.$post({
          header: { authorization: `Bearer ${token}` },
        })
      } finally {
        spy.mockRestore()
      }
    })

    test('409が返ること', () => {
      expect(response.status).toBe(409)
    })

    test('トークンを払い出さず、デバイスも生成しないこと', async () => {
      expect(await response.json()).toStrictEqual({ message: 'Conflict' })
      expect(await db.$count(devicesTable)).toBe(deviceCountBefore)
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
        { method: 'POST' },
        env,
      )

      expect(response.status).toBe(400)
      expect(await response.json()).toStrictEqual({ message: 'Bad Request' })
    })

    test.each(['Basic token', 'Bearer', 'Bearer token extra', 'token'])(
      'Authorization: %s の場合に400が返ること',
      async (authorization) => {
        const response = await client.index.$post({ header: { authorization } })

        expect(response.status).toBe(400)
        expect(await response.json()).toStrictEqual({ message: 'Bad Request' })
      },
    )
  })
})

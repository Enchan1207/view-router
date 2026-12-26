import { deviceRegistrationsTable } from '@view-router/database/tables/device-registrations'
import { devicesTable } from '@view-router/database/tables/devices'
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

      response = await client.index.$post({ query: { token } })
      assert(response.ok)
      body = await response.json()
    })

    test('201が返ること', () => {
      expect(response.status).toBe(201)
    })

    test('device_idが返ること', () => {
      expect(body).toStrictEqual({ device_id: expect.any(String) })
    })

    test('device_idに対応するデバイスが存在すること', async () => {
      const devices = await db
        .select()
        .from(devicesTable)
        .where(eq(devicesTable.id, body.device_id))

      expect(devices).toHaveLength(1)
    })

    test('対象の登録がconsumedになっていること', async () => {
      const registrations = await db
        .select()
        .from(deviceRegistrationsTable)
        .where(eq(deviceRegistrationsTable.id, registration.id))

      expect(registrations.at(0)?.state).toBe('consumed')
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

      response = await client.index.$post({ query: { token } })
    })

    test('409が返ること', () => {
      expect(response.status).toBe(409)
    })
  })

  describe('異常系: 存在しない', () => {
    let response: Awaited<ReturnType<typeof client.index.$post>>

    beforeAll(async () => {
      response = await client.index.$post({ query: { token: 'unknown-token' } })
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

      response = await client.index.$post({ query: { token } })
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

      response = await client.index.$post({ query: { token } })
    })

    test('404が返ること', () => {
      expect(response.status).toBe(404)
    })
  })

  describe('異常系: 完了処理が競合する', () => {
    const [registration, token] = provisionDeviceRegistration(now.timestamp())
    let response: Awaited<ReturnType<typeof client.index.$post>>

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
        response = await client.index.$post({ query: { token } })
      } finally {
        spy.mockRestore()
      }
    })

    test('409が返ること', () => {
      expect(response.status).toBe(409)
    })
  })
})

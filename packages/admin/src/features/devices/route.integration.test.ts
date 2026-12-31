import { deviceRegistrationsTable } from '@view-router/database/tables/device-registrations'
import { devicesTable } from '@view-router/database/tables/devices'
import { createDeviceId } from '@view-router/domain/device'
import { createDeviceRegistrationId } from '@view-router/domain/device-registration'
import { dayjs } from '@view-router/foundation/date'
import { env } from 'cloudflare:workers'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { testClient } from 'hono/testing'
import app from 'src/index'
import { beforeAll, describe, expect, test } from 'vitest'

describe('デバイス管理', () => {
  const db = drizzle(env.D1)
  const client = testClient(app, env)
  const origin = 'https://admin.example.com'
  const now = dayjs()
  const pendingId = createDeviceRegistrationId()
  const expiredId = createDeviceRegistrationId()
  const approvedId = createDeviceRegistrationId()
  const consumedId = createDeviceRegistrationId()
  const expiredApprovedId = createDeviceRegistrationId()
  const expiredConsumedId = createDeviceRegistrationId()
  const deviceId = createDeviceId()
  const retainedDeviceId = createDeviceId()

  const post = (path: string, body?: URLSearchParams, source = origin) =>
    app.request(
      `${origin}${path}`,
      {
        method: 'POST',
        headers: { Origin: source },
        body: body ?? new URLSearchParams(),
      },
      env,
    )

  let body: string

  beforeAll(async () => {
    await db.insert(deviceRegistrationsTable).values([
      {
        id: pendingId,
        code: 'ABCDEFGH',
        state: 'pending',
        token_hash: 'private-registration-hash',
        expires_at: now.add(10, 'minute').toDate(),
        created_at: now.toDate(),
        updated_at: now.toDate(),
      },
      {
        id: expiredId,
        code: '01234567',
        state: 'pending',
        token_hash: 'expired-registration-hash',
        expires_at: now.subtract(1, 'minute').toDate(),
        created_at: now.subtract(11, 'minute').toDate(),
        updated_at: now.subtract(11, 'minute').toDate(),
      },
      {
        id: approvedId,
        code: 'APPROVED',
        state: 'approved',
        token_hash: 'approved-registration-hash',
        expires_at: now.add(8, 'minute').toDate(),
        created_at: now.subtract(2, 'minute').toDate(),
        updated_at: now.toDate(),
      },
      {
        id: consumedId,
        code: 'CONSUMED',
        state: 'consumed',
        token_hash: 'consumed-registration-hash',
        expires_at: now.add(7, 'minute').toDate(),
        created_at: now.subtract(3, 'minute').toDate(),
        updated_at: now.toDate(),
      },
      {
        id: expiredApprovedId,
        code: 'EXPIRED1',
        state: 'approved',
        token_hash: 'expired-approved-registration-hash',
        expires_at: now.toDate(),
        created_at: now.subtract(10, 'minute').toDate(),
        updated_at: now.toDate(),
      },
      {
        id: expiredConsumedId,
        code: 'EXPIRED2',
        state: 'consumed',
        token_hash: 'expired-consumed-registration-hash',
        expires_at: now.subtract(2, 'minute').toDate(),
        created_at: now.subtract(12, 'minute').toDate(),
        updated_at: now.toDate(),
      },
    ])
    await db.insert(devicesTable).values([
      {
        id: deviceId,
        access_token_hash: 'private-device-hash',
        apns_token: 'private-apns-token',
        created_at: now.toDate(),
        updated_at: now.toDate(),
      },
      {
        id: retainedDeviceId,
        access_token_hash: 'other-device-hash',
        apns_token: null,
        created_at: now.toDate(),
        updated_at: now.toDate(),
      },
    ])

    const response = await app.request(`${origin}/devices`, {}, env)
    body = await response.text()
  })

  test('デバイス一覧と登録リクエストのマウント先を描画し、トークンを描画しない', () => {
    expect({
      mount: body.includes('id="registration-list"'),
      loading: body.includes('登録リクエストを取得しています…'),
      initialData: body.includes('data-initial='),
      code: body.includes('ABCDEFGH'),
      device: body.includes(deviceId),
      tokenHash: body.includes('private-registration-hash'),
      accessToken: body.includes('private-device-hash'),
      apnsToken: body.includes('private-apns-token'),
    }).toStrictEqual({
      mount: true,
      loading: true,
      initialData: false,
      code: false,
      device: true,
      tokenHash: false,
      accessToken: false,
      apnsToken: false,
    })
  })

  test('登録リクエスト一覧を取得し、公開する項目と有効期限を返す', async () => {
    const response = await client.devices.registrations.$get({ query: {} })
    const result = await response.json()

    expect({
      status: response.status,
      cacheControl: response.headers.get('Cache-Control'),
      body: result,
    }).toStrictEqual({
      status: 200,
      cacheControl: 'no-store',
      body: {
        now: expect.any(Number),
        items: [
          {
            id: pendingId,
            code: 'ABCDEFGH',
            state: 'pending',
            expired: false,
            expires_at: now.add(10, 'minute').timestamp(),
          },
          {
            id: approvedId,
            code: 'APPROVED',
            state: 'approved',
            expired: false,
            expires_at: now.add(8, 'minute').timestamp(),
          },
          {
            id: consumedId,
            code: 'CONSUMED',
            state: 'consumed',
            expired: false,
            expires_at: now.add(7, 'minute').timestamp(),
          },
          {
            id: expiredApprovedId,
            code: 'EXPIRED1',
            state: 'expired',
            expired: true,
            expires_at: now.timestamp(),
          },
          {
            id: expiredId,
            code: '01234567',
            state: 'expired',
            expired: true,
            expires_at: now.subtract(1, 'minute').timestamp(),
          },
          {
            id: expiredConsumedId,
            code: 'EXPIRED2',
            state: 'consumed',
            expired: true,
            expires_at: now.subtract(2, 'minute').timestamp(),
          },
        ],
      },
    })
  })

  test('通知未登録（APNs）のデバイスだけを表示する', async () => {
    const response = await client.devices.$get({
      query: { subscribed: 'false' },
    })
    const content = await response.text()

    expect({
      status: response.status,
      subscribed: content.includes(deviceId),
      unsubscribed: content.includes(retainedDeviceId),
    }).toStrictEqual({
      status: 200,
      subscribed: false,
      unsubscribed: true,
    })
  })

  test('有効な承認待ちのリクエストだけを取得する', async () => {
    const response = await client.devices.registrations.$get({
      query: { pending_only: 'true' },
    })

    expect({
      status: response.status,
      body: await response.json(),
    }).toStrictEqual({
      status: 200,
      body: {
        now: expect.any(Number),
        items: [
          {
            id: pendingId,
            code: 'ABCDEFGH',
            state: 'pending',
            expired: false,
            expires_at: now.add(10, 'minute').timestamp(),
          },
        ],
      },
    })
  })

  describe('不正な絞り込み条件', () => {
    let htmlResponse: Response
    let jsonResponse: Response
    let jsonBody: unknown

    beforeAll(async () => {
      htmlResponse = await app.request(
        `${origin}/devices?subscribed=invalid`,
        {},
        env,
      )
      jsonResponse = await app.request(
        `${origin}/devices/registrations?pending_only=invalid`,
        {},
        env,
      )
      jsonBody = await jsonResponse.json()
    })

    test('デフォルトの応答で HTML の 400 を返す', () => {
      expect({
        status: htmlResponse.status,
        contentType: htmlResponse.headers.get('Content-Type'),
      }).toStrictEqual({
        status: 400,
        contentType: expect.stringContaining('text/html'),
      })
    })

    test('指定したコールバックで JSON の 400 を返す', () => {
      expect({
        status: jsonResponse.status,
        contentType: jsonResponse.headers.get('Content-Type'),
        body: jsonBody,
      }).toStrictEqual({
        status: 400,
        contentType: expect.stringContaining('application/json'),
        body: { message: 'Bad Request' },
      })
    })
  })

  test('別オリジンからの承認を拒否する', async () => {
    const response = await post(
      '/devices/registrations/approve',
      new URLSearchParams({ id: pendingId }),
      'https://other.example.com',
    )

    expect(response.status).toBe(403)
  })

  test('有効な登録をID指定で承認し、再承認を拒否する', async () => {
    const form = new URLSearchParams({ id: pendingId })
    const response = await post('/devices/registrations/approve', form)
    const repeated = await post('/devices/registrations/approve', form)
    const [row] = await db
      .select()
      .from(deviceRegistrationsTable)
      .where(eq(deviceRegistrationsTable.id, pendingId))

    const list = await client.devices.registrations.$get({ query: {} })
    const result = await list.json()

    expect({
      status: response.status,
      location: response.headers.get('Location'),
      state: row?.state,
      repeated: repeated.status,
      listStatus: list.status,
      list: result,
    }).toStrictEqual({
      status: 303,
      location: '/devices',
      state: 'approved',
      repeated: 409,
      listStatus: 200,
      list: expect.objectContaining({
        items: expect.arrayContaining([
          expect.objectContaining({ id: pendingId, state: 'approved' }),
        ]),
      }),
    })
  })

  test('期限切れ登録を承認できず、削除では有効な登録を残す', async () => {
    const expired = await post(
      '/devices/registrations/approve',
      new URLSearchParams({ id: expiredId }),
    )
    const cleanup = await post('/devices/registrations/cleanup')
    const rows = await db
      .select({ id: deviceRegistrationsTable.id })
      .from(deviceRegistrationsTable)

    expect({
      expired: expired.status,
      cleanup: cleanup.status,
      remaining: rows.map((row) => row.id).toSorted(),
    }).toStrictEqual({
      expired: 409,
      cleanup: 303,
      remaining: [pendingId, approvedId, consumedId].toSorted(),
    })
  })

  test('指定されたデバイスだけを解除する', async () => {
    const response = await post(`/devices/${deviceId}/revoke`)
    const rows = await db.select({ id: devicesTable.id }).from(devicesTable)

    expect({
      status: response.status,
      remaining: rows.map((row) => row.id),
    }).toStrictEqual({
      status: 303,
      remaining: [retainedDeviceId],
    })
  })
})

import { deviceRegistrationsTable } from '@view-router/database/tables/device-registrations'
import { devicesTable } from '@view-router/database/tables/devices'
import { transactionsTable } from '@view-router/database/tables/transactions'
import { createDeviceId } from '@view-router/domain/device'
import { createDeviceRegistrationId } from '@view-router/domain/device-registration'
import { createTransactionId } from '@view-router/domain/transaction'
import { dayjs } from '@view-router/foundation/date'
import { env } from 'cloudflare:workers'
import { drizzle } from 'drizzle-orm/d1'
import { testClient } from 'hono/testing'
import app from 'src/index'
import { beforeAll, describe, expect, test } from 'vitest'

describe('ホーム画面', () => {
  const db = drizzle(env.D1)
  const client = testClient(app, env)
  let shell: string
  let emptyResponses: unknown[]

  beforeAll(async () => {
    const response = await client.index.$get()
    shell = await response.text()
    const responses = await Promise.all([
      client.home.registrations.$get(),
      client.home.devices.$get(),
      client.home.transactions.$get(),
    ])
    emptyResponses = await Promise.all(
      responses.map(async (result) => ({
        status: result.status,
        cacheControl: result.headers.get('Cache-Control'),
        body: await result.json(),
      })),
    )
  })

  test('カードの枠と管理画面へのリンクを先に表示する', () => {
    expect({
      registrations: shell.includes('id="home-registrations"'),
      devices: shell.includes('id="home-devices"'),
      transactions: shell.includes('id="home-transactions"'),
      loading: shell.includes('読み込んでいます…'),
      home: shell.includes(
        'href="/" class="py-3 menu-active" aria-current="page"',
      ),
      deviceLink: shell.includes('href="/devices"'),
      transactionLink: shell.includes('href="/transactions"'),
    }).toStrictEqual({
      registrations: true,
      devices: true,
      transactions: true,
      loading: true,
      home: true,
      deviceLink: true,
      transactionLink: true,
    })
  })

  test('空のデータでもキャッシュされないゼロ件の概要を返す', () => {
    expect(emptyResponses).toStrictEqual([
      { status: 200, cacheControl: 'no-store', body: { pending: 0 } },
      {
        status: 200,
        cacheControl: 'no-store',
        body: { total: 0, unsubscribed: 0 },
      },
      { status: 200, cacheControl: 'no-store', body: { items: [] } },
    ])
  })

  describe('登録と取引がある場合', () => {
    const now = dayjs()
    const transactionIds = Array.from({ length: 6 }, () =>
      createTransactionId(),
    )
      .toSorted()
      .toReversed()
    const transactions = transactionIds.map((id, index) => ({
      id,
      used_at: now.subtract(Math.max(0, index - 1), 'minute').toDate(),
      merchant_name: index === 0 ? '<script>店舗</script>' : `店舗${index}`,
      amount: index * 100,
      created_at: now.toDate(),
    }))
    let summaries: unknown[]

    beforeAll(async () => {
      await db.insert(devicesTable).values([
        {
          id: createDeviceId(),
          access_token_hash: 'home-access-1',
          apns_token: 'home-private-apns',
          created_at: now.toDate(),
          updated_at: now.toDate(),
        },
        {
          id: createDeviceId(),
          access_token_hash: 'home-access-2',
          apns_token: null,
          created_at: now.toDate(),
          updated_at: now.toDate(),
        },
      ])
      await db.insert(deviceRegistrationsTable).values([
        {
          id: createDeviceRegistrationId(),
          code: 'PENDING1',
          state: 'pending',
          token_hash: 'home-pending',
          expires_at: now.add(10, 'minute').toDate(),
          created_at: now.toDate(),
          updated_at: now.toDate(),
        },
        {
          id: createDeviceRegistrationId(),
          code: 'EXPIRED1',
          state: 'pending',
          token_hash: 'home-expired',
          expires_at: now.toDate(),
          created_at: now.toDate(),
          updated_at: now.toDate(),
        },
        {
          id: createDeviceRegistrationId(),
          code: 'APPROVED',
          state: 'approved',
          token_hash: 'home-approved',
          expires_at: now.add(10, 'minute').toDate(),
          created_at: now.toDate(),
          updated_at: now.toDate(),
        },
        {
          id: createDeviceRegistrationId(),
          code: 'CONSUMED',
          state: 'consumed',
          token_hash: 'home-consumed',
          expires_at: now.add(10, 'minute').toDate(),
          created_at: now.toDate(),
          updated_at: now.toDate(),
        },
      ])
      await db.insert(transactionsTable).values(transactions)
      const responses = await Promise.all([
        client.home.registrations.$get(),
        client.home.devices.$get(),
        client.home.transactions.$get(),
      ])
      summaries = await Promise.all(
        responses.map((response) => response.json()),
      )
    })

    test('有効な承認待ちと APNs 未登録を集計し、取引は同時刻の順序も含めて直近5件を返す', () => {
      expect(summaries).toStrictEqual([
        { pending: 1 },
        { total: 2, unsubscribed: 1 },
        {
          items: transactions.slice(0, 5).map((transaction) => ({
            id: transaction.id,
            used_at: dayjs(transaction.used_at).timestamp(),
            merchant_name: transaction.merchant_name,
            amount: transaction.amount,
          })),
        },
      ])
    })
  })

  describe('データ取得に失敗する場合', () => {
    let results: unknown[]
    let homeStatus: number

    beforeAll(async () => {
      const bindings = {
        ...env,
        D1: {
          prepare: () => {
            throw new Error('database unavailable')
          },
        },
      }
      const responses = await Promise.all([
        app.request('/home/registrations', {}, bindings),
        app.request('/home/devices', {}, bindings),
        app.request('/home/transactions', {}, bindings),
      ])
      results = await Promise.all(
        responses.map(async (response) => ({
          status: response.status,
          body: await response.json(),
        })),
      )
      const home = await app.request('/', {}, bindings)
      homeStatus = home.status
    })

    test('すべての概要 API は内部情報を含めない JSON エラーを返す', () => {
      expect(results).toStrictEqual([
        { status: 500, body: { message: 'Internal Server Error' } },
        { status: 500, body: { message: 'Internal Server Error' } },
        { status: 500, body: { message: 'Internal Server Error' } },
      ])
    })

    test('ホームの枠はデータ取得に依存せず表示できる', () => {
      expect(homeStatus).toBe(200)
    })
  })
})

import { transactionsTable } from '@view-router/database/tables/transactions'
import { dayjs, toDate } from '@view-router/foundation/date'
import { env } from 'cloudflare:workers'
import { drizzle } from 'drizzle-orm/d1'
import app from 'src/index'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'

describe('pOST /transactions/create', () => {
  const db = drizzle(env.D1)
  const origin = 'https://admin.example.com'
  const now = dayjs.utc('2026-12-29T09:00:00Z').timestamp()
  const published: unknown[] = []
  let queueUnavailable = false

  beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(now)
    vi.spyOn(console, 'info').mockReturnValue(undefined)
    vi.spyOn(console, 'error').mockReturnValue(undefined)
    vi.spyOn(env.NOTIFICATIONS, 'send').mockImplementation((body) => {
      if (queueUnavailable) {
        return Promise.reject(new Error('Queue unavailable'))
      }
      published.push(body)
      return Promise.resolve({
        metadata: { metrics: { backlogCount: 0, backlogBytes: 0 } },
      })
    })
  })

  afterAll(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  describe('正常系', () => {
    let response: Response
    let stored: (typeof transactionsTable.$inferSelect)[]

    beforeAll(async () => {
      response = await app.request(
        `${origin}/transactions/create`,
        {
          method: 'POST',
          headers: { Origin: origin },
          body: new URLSearchParams({
            merchantName: ' テスト店舗 ',
            amount: '1234',
          }),
        },
        env,
      )
      stored = await db.select().from(transactionsTable)
    })

    test('履歴一覧へ303で戻る', () => {
      expect({
        status: response.status,
        location: response.headers.get('Location'),
      }).toStrictEqual({ status: 303, location: '/transactions' })
    })

    test('実行日時で取引を作成する', () => {
      expect(stored).toStrictEqual([
        {
          id: expect.any(String),
          used_at: toDate(now),
          created_at: toDate(now),
          merchant_name: 'テスト店舗',
          amount: 1234,
        },
      ])
    })

    test('保存されたIDで通知を依頼する', () => {
      expect(published).toStrictEqual([{ transactionId: stored.at(0)?.id }])
    })

    test('応答をキャッシュさせない', () => {
      expect(response.headers.get('Cache-Control')).toBe('no-store')
    })
  })

  describe.each([
    { name: '入力不正', merchantName: '', source: origin, status: 400 },
    {
      name: '別オリジンからの送信',
      merchantName: 'テスト店舗',
      source: 'https://other.example.com',
      status: 403,
    },
  ])('$name', ({ merchantName, source, status }) => {
    let response: Response
    let beforeCount: number
    let afterCount: number
    let beforePublished: number

    beforeAll(async () => {
      beforeCount = await db
        .select()
        .from(transactionsTable)
        .then((rows) => rows.length)
      beforePublished = published.length
      response = await app.request(
        `${origin}/transactions/create`,
        {
          method: 'POST',
          headers: { Origin: source },
          body: new URLSearchParams({ merchantName, amount: '1234' }),
        },
        env,
      )
      afterCount = await db
        .select()
        .from(transactionsTable)
        .then((rows) => rows.length)
    })

    test('要求を拒否する', () => {
      expect(response.status).toBe(status)
    })

    test('保存と通知依頼を行わない', () => {
      expect({ records: afterCount, messages: published.length }).toStrictEqual(
        { records: beforeCount, messages: beforePublished },
      )
    })
  })

  describe('queue投入に失敗する', () => {
    let response: Response
    let body: string
    let stored: (typeof transactionsTable.$inferSelect)[]

    beforeAll(async () => {
      await db.delete(transactionsTable)
      queueUnavailable = true
      try {
        response = await app.request(
          `${origin}/transactions/create`,
          {
            method: 'POST',
            headers: { Origin: origin },
            body: new URLSearchParams({
              merchantName: 'テスト店舗',
              amount: '1234',
            }),
          },
          env,
        )
        body = await response.text()
      } finally {
        queueUnavailable = false
      }
      stored = await db.select().from(transactionsTable)
    })

    test('失敗を500で返す', () => {
      expect(response.status).toBe(500)
    })

    test('履歴は保存済みであることを伝える', () => {
      expect(body).toContain(
        '利用記録は保存されましたが、通知を依頼できませんでした',
      )
    })

    test('保存済みの履歴を残す', () => {
      expect(stored).toHaveLength(1)
    })
  })

  describe('dB保存に失敗する', () => {
    let response: Response
    let body: string
    let beforePublished: number

    beforeAll(async () => {
      beforePublished = published.length
      await env.D1.exec(
        'ALTER TABLE transactions RENAME TO transactions_unavailable',
      )
      try {
        response = await app.request(
          `${origin}/transactions/create`,
          {
            method: 'POST',
            headers: { Origin: origin },
            body: new URLSearchParams({
              merchantName: 'テスト店舗',
              amount: '1234',
            }),
          },
          env,
        )
        body = await response.text()
      } finally {
        await env.D1.exec(
          'ALTER TABLE transactions_unavailable RENAME TO transactions',
        )
      }
    })

    test('作成失敗を500で返す', () => {
      expect(response.status).toBe(500)
    })

    test('履歴の作成に失敗したことを伝える', () => {
      expect(body).toContain('利用記録を作成できませんでした')
    })

    test('通知を依頼しない', () => {
      expect(published).toHaveLength(beforePublished)
    })
  })
})

import { transactionsTable } from '@view-router/database/tables/transactions'
import { createTransactionId } from '@view-router/domain/transaction'
import { dayjs } from '@view-router/foundation/date'
import { createExecutionContext } from 'cloudflare:test'
import { env } from 'cloudflare:workers'
import { drizzle } from 'drizzle-orm/d1'
import { testClient } from 'hono/testing'
import worker, { app } from 'src/index'
import { beforeAll, describe, expect, test } from 'vitest'

describe('取引履歴の管理画面', () => {
  const db = drizzle(env.D1)
  const client = testClient(app, env)
  const usedAt = dayjs('2026-12-01T15:00:00Z')
  const [firstId, secondId] = [createTransactionId(), createTransactionId()]
    .toSorted()
    .toReversed()

  if (firstId === undefined || secondId === undefined) {
    throw new Error('利用記録の ID が不足しています')
  }

  beforeAll(async () => {
    await db.insert(transactionsTable).values([
      {
        id: firstId,
        used_at: usedAt.toDate(),
        amount: 100,
        merchant_name: '<script>店</script>',
        created_at: usedAt.toDate(),
      },
      {
        id: secondId,
        used_at: usedAt.toDate(),
        amount: 200,
        merchant_name: '次の店舗',
        created_at: usedAt.toDate(),
      },
      {
        id: createTransactionId(),
        used_at: usedAt.subtract(1, 'second').toDate(),
        amount: 300,
        merchant_name: '前日の店舗',
        created_at: usedAt.toDate(),
      },
    ])
  })

  describe('絞り込みとページング', () => {
    let firstStatus: number
    let cacheControl: string | null
    let firstBody: string
    let secondBody: string

    beforeAll(async () => {
      const first = await client.transactions.$get({
        query: { from: '2026-12-02', to: '2026-12-02', limit: '1' },
      })
      firstStatus = first.status
      cacheControl = first.headers.get('Cache-Control')
      firstBody = await first.text()
      const next = /href="(?<url>[^"]+)" rel="next"/u.exec(firstBody)?.groups?.[
        'url'
      ]
      if (next === undefined) {
        throw new Error('次のページへのリンクがありません')
      }
      const url = new URL(
        next.replaceAll('&amp;', '&'),
        'https://admin.example.com',
      )
      const second = await app.request(url, {}, env)
      secondBody = await second.text()
    })

    test('200を返す', () => {
      expect(firstStatus).toBe(200)
    })

    test('キャッシュを禁止する', () => {
      expect(cacheControl).toBe('no-store')
    })

    test('生成された Tailwind CSS を返す', () => {
      expect(firstBody).toContain('.bg-slate-50')
    })

    test('jSTの日時で描画する', () => {
      expect(firstBody).toContain('2026/12/02 00:00:00')
    })

    test('加盟店名をエスケープする', () => {
      expect(firstBody).toContain('&lt;script&gt;店&lt;/script&gt;')
    })

    test('同時刻の次の記録を取得する', () => {
      expect(secondBody).toContain('次の店舗')
    })

    test('最終ページに次のページへのリンクがない', () => {
      expect(secondBody).not.toContain('rel="next"')
    })
  })

  describe('空の検索期間', () => {
    let status: number

    beforeAll(async () => {
      const response = await client.transactions.$get({
        query: { from: '', to: '' },
      })
      status = response.status
    })

    test('200を返す', () => {
      expect(status).toBe(200)
    })
  })

  describe.each([
    { from: 'invalid' },
    { from: '2026-12-03', to: '2026-12-02' },
  ])('不正な検索条件 %j', (query) => {
    let status: number

    beforeAll(async () => {
      const response = await client.transactions.$get({ query })
      status = response.status
    })

    test('400を返す', () => {
      expect(status).toBe(400)
    })
  })

  describe('accessコンテキストがない場合', () => {
    let status: number

    beforeAll(async () => {
      const request = new Request('https://admin.example.com/transactions')
      const response = await worker.fetch(
        request,
        env,
        createExecutionContext(),
      )
      status = response.status
    })

    test('403を返す', () => {
      expect(status).toBe(403)
    })
  })
})

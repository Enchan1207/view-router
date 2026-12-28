import assert from 'node:assert/strict'

import { transactionsTable } from '@view-router/database/tables/transactions'
import { TransactionExtractionError } from '@view-router/domain/email/errors'
import { dayjs, toDate } from '@view-router/foundation/date'
import { env } from 'cloudflare:workers'
import { drizzle } from 'drizzle-orm/d1'
import { ActionUnexpectedError } from 'src/lib/errors/action'
import { RepositoryUnexpectedError } from 'src/lib/errors/repository'
import { EmailParseError } from 'src/lib/mail-parser/errors'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'

import { createEmailHandler } from './action'

describe('createEmailHandler', () => {
  const db = drizzle(env.D1)
  const now = dayjs.utc('2026-12-28T05:00:00Z').timestamp()

  beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(now)
  })

  afterAll(() => {
    vi.useRealTimers()
  })

  describe('正常系: 利用通知メール', () => {
    const fixture = [
      'From: Card Service <notice@example.com>',
      'Subject: ご利用通知',
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=utf-8',
      '',
      'ご利用日時：2026/12/28 12:34',
      'ご利用金額：1,234円',
      'ご利用先：テスト店舗',
    ].join('\r\n')
    const infoCalls: unknown[][] = []
    const errorCalls: unknown[][] = []
    let stored: (typeof transactionsTable.$inferSelect)[]

    beforeAll(async () => {
      const handleEmail = createEmailHandler({
        db: env.D1,
        logger: {
          debug: () => undefined,
          info: (...args) => {
            infoCalls.push(args)
          },
          warn: () => undefined,
          error: (...args) => {
            errorCalls.push(args)
          },
        },
      })
      const raw = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(fixture))
          controller.close()
        },
      })
      await handleEmail(raw)
      stored = await db.select().from(transactionsTable)
    })

    test('本文から抽出した取引を一件保存する', () => {
      expect(stored).toStrictEqual([
        {
          id: expect.any(String),
          used_at: toDate(dayjs.utc('2026-12-28T03:34:00Z').timestamp()),
          amount: 1234,
          merchant_name: 'テスト店舗',
          created_at: toDate(now),
        },
      ])
    })

    test('保存した取引をログに記録する', () => {
      const transaction = stored.at(0)
      assert.ok(transaction)

      expect({ infoCalls, errorCalls }).toStrictEqual({
        infoCalls: [
          [
            '利用記録を保存しました',
            {
              transaction: {
                id: transaction.id,
                usedAt: dayjs.utc('2026-12-28T03:34:00Z').timestamp(),
                amount: 1234,
                merchantName: 'テスト店舗',
                createdAt: now,
              },
            },
          ],
        ],
        errorCalls: [],
      })
    })
  })

  describe.each([
    {
      name: '取引情報のないメール',
      fixture: [
        'From: friend@example.com',
        'Subject: こんにちは',
        'Content-Type: text/plain; charset=utf-8',
        '',
        'これは取引通知ではありません',
      ].join('\r\n'),
      errorType: TransactionExtractionError,
    },
    {
      name: 'メールとして解析できない入力',
      fixture: 'not a valid email',
      errorType: EmailParseError,
    },
  ])('$name', ({ fixture, errorType }) => {
    const infoCalls: unknown[][] = []
    const errorCalls: unknown[][] = []
    let beforeCount: number
    let afterCount: number

    beforeAll(async () => {
      beforeCount = await db
        .select()
        .from(transactionsTable)
        .then((rows) => rows.length)
      const handleEmail = createEmailHandler({
        db: env.D1,
        logger: {
          debug: () => undefined,
          info: (...args) => {
            infoCalls.push(args)
          },
          warn: () => undefined,
          error: (...args) => {
            errorCalls.push(args)
          },
        },
      })
      const raw = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(fixture))
          controller.close()
        },
      })
      await handleEmail(raw)
      afterCount = await db
        .select()
        .from(transactionsTable)
        .then((rows) => rows.length)
    })

    test('失敗をログに記録し正常終了する', () => {
      expect({ infoCalls, errorCalls }).toStrictEqual({
        infoCalls: [],
        errorCalls: [
          ['メールの処理中にエラーが発生しました', expect.any(errorType)],
        ],
      })
    })

    test('取引を保存しない', () => {
      expect(afterCount).toBe(beforeCount)
    })
  })

  describe('異常系: 保存先テーブルが利用できない', () => {
    const fixture = [
      'From: notice@example.com',
      'Subject: ご利用通知',
      'Content-Type: text/plain; charset=utf-8',
      '',
      'ご利用日時：2026/12/28 12:34',
      'ご利用金額：1,234円',
      'ご利用先：保存失敗店舗',
    ].join('\r\n')
    let actual: unknown

    beforeAll(async () => {
      const handleEmail = createEmailHandler({
        db: env.D1,
        logger: {
          debug: () => undefined,
          info: () => undefined,
          warn: () => undefined,
          error: () => undefined,
        },
      })
      const raw = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(fixture))
          controller.close()
        },
      })
      await env.D1.exec(
        'ALTER TABLE transactions RENAME TO transactions_unavailable',
      )
      try {
        await handleEmail(raw)
      } catch (error: unknown) {
        actual = error
      } finally {
        await env.D1.exec(
          'ALTER TABLE transactions_unavailable RENAME TO transactions',
        )
      }
    })

    test('想定外の失敗をActionUnexpectedErrorに包んで再送出する', () => {
      expect(actual).toBeInstanceOf(ActionUnexpectedError)
    })

    test('保存時のエラーを原因として保持する', () => {
      assert.ok(actual instanceof ActionUnexpectedError)

      expect(actual.cause).toBeInstanceOf(RepositoryUnexpectedError)
    })
  })
})

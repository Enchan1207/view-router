import assert from 'node:assert/strict'

import { RepositoryUnexpectedError } from '@view-router/database/lib/errors'
import { transactionsTable } from '@view-router/database/tables/transactions'
import {
  EmailSenderNotAllowedError,
  TransactionExtractionError,
} from '@view-router/domain/email/errors'
import { dayjs, toDate } from '@view-router/foundation/date'
import { ActionUnexpectedError } from '@view-router/foundation/errors/action'
import { env } from 'cloudflare:workers'
import { drizzle } from 'drizzle-orm/d1'
import {
  EmailAuthenticationError,
  EmailParseError,
} from 'src/lib/mail-parser/errors'
import { NotificationPublishError } from 'src/lib/notification-publisher/errors'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'

import { createEmailHandler } from './action'
import transactionNotificationEmail from './fixtures/transaction-notification.eml?raw'

describe('createEmailHandler', () => {
  const db = drizzle(env.D1)
  const now = dayjs.utc('2026-12-28T05:00:00Z').timestamp()
  const published: unknown[] = []

  beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(now)
    vi.spyOn(env.NOTIFICATIONS, 'send').mockImplementation((body) => {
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

  describe('正常系: 利用通知メール', () => {
    const infoCalls: unknown[][] = []
    const errorCalls: unknown[][] = []
    let stored: (typeof transactionsTable.$inferSelect)[]

    beforeAll(async () => {
      const handleEmail = createEmailHandler({
        db: env.D1,
        notifications: env.NOTIFICATIONS,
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
          controller.enqueue(
            new TextEncoder().encode(transactionNotificationEmail),
          )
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
          used_at: toDate(dayjs.utc('2026-12-28T03:34:56Z').timestamp()),
          amount: 1234,
          merchant_name: '国内加盟店',
          created_at: toDate(now),
        },
      ])
    })

    test('保存した取引IDを通知Queueへ投入する', () => {
      const transaction = stored.at(0)
      assert.ok(transaction)

      expect(published).toStrictEqual([{ transactionId: transaction.id }])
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
                usedAt: dayjs.utc('2026-12-28T03:34:56Z').timestamp(),
                amount: 1234,
                merchantName: '国内加盟店',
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
      name: '認証結果がないメール',
      fixture: transactionNotificationEmail.replace(
        /^Authentication-Results:[^\r\n]*\r?\n/u,
        '',
      ),
      errorType: EmailAuthenticationError,
    },
    {
      name: 'DMARC 認証に失敗したメール',
      fixture: transactionNotificationEmail.replace('dmarc=pass', 'dmarc=fail'),
      errorType: EmailAuthenticationError,
    },
    {
      name: 'Cloudflare 以外の認証結果が先頭にあるメール',
      fixture: `Authentication-Results: other.example; dmarc=pass\r\n${transactionNotificationEmail}`,
      errorType: EmailAuthenticationError,
    },
    {
      name: '先頭の認証失敗後に合格結果があるメール',
      fixture: `Authentication-Results: mx.cloudflare.net; dmarc=fail\r\n${transactionNotificationEmail}`,
      errorType: EmailAuthenticationError,
    },
    {
      name: '許可されていない送信元のメール',
      fixture: transactionNotificationEmail.replace(
        'viewcard@mail.viewsnet.jp',
        'other@example.com',
      ),
      errorType: EmailSenderNotAllowedError,
    },
    {
      name: '取引情報のないメール',
      fixture: [
        'Authentication-Results: mx.cloudflare.net; dmarc=pass',
        'From: viewcard@mail.viewsnet.jp',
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
    let publishedCount: number
    let afterCount: number

    beforeAll(async () => {
      publishedCount = published.length
      beforeCount = await db
        .select()
        .from(transactionsTable)
        .then((rows) => rows.length)
      const handleEmail = createEmailHandler({
        db: env.D1,
        notifications: env.NOTIFICATIONS,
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

    test('通知を依頼しない', () => {
      expect(published).toHaveLength(publishedCount)
    })

    test('取引を保存しない', () => {
      expect(afterCount).toBe(beforeCount)
    })
  })

  describe('異常系: 保存先テーブルが利用できない', () => {
    let actual: unknown

    beforeAll(async () => {
      const handleEmail = createEmailHandler({
        db: env.D1,
        notifications: env.NOTIFICATIONS,
        logger: {
          debug: () => undefined,
          info: () => undefined,
          warn: () => undefined,
          error: () => undefined,
        },
      })
      const raw = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(
            new TextEncoder().encode(transactionNotificationEmail),
          )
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

  describe('異常系: 通知Queueへの投入に失敗する', () => {
    let actual: unknown
    let stored: (typeof transactionsTable.$inferSelect)[]

    beforeAll(async () => {
      await db.delete(transactionsTable)
      vi.spyOn(env.NOTIFICATIONS, 'send').mockRejectedValueOnce(
        new Error('Queue unavailable'),
      )
      const handleEmail = createEmailHandler({
        db: env.D1,
        notifications: env.NOTIFICATIONS,
        logger: {
          debug: () => undefined,
          info: () => undefined,
          warn: () => undefined,
          error: () => undefined,
        },
      })
      const raw = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(
            new TextEncoder().encode(transactionNotificationEmail),
          )
          controller.close()
        },
      })
      try {
        await handleEmail(raw)
      } catch (error: unknown) {
        actual = error
      }
      stored = await db.select().from(transactionsTable)
    })

    test('保存した履歴は残す', () => {
      expect(stored).toHaveLength(1)
    })

    test('投入失敗を原因として再送出する', () => {
      assert.ok(actual instanceof ActionUnexpectedError)

      expect(actual.cause).toBeInstanceOf(NotificationPublishError)
    })
  })
})

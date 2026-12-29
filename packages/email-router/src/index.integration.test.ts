import { transactionsTable } from '@view-router/database/tables/transactions'
import { createExecutionContext } from 'cloudflare:test'
import { env } from 'cloudflare:workers'
import { drizzle } from 'drizzle-orm/d1'
import transactionNotificationEmail from 'src/features/handle-mail/fixtures/transaction-notification.eml?raw'
import worker from 'src/index'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'

describe('email entrypoint', () => {
  describe.each(['success', 'failure'])('通知Queue: %s', (outcome) => {
    const forwarded: string[] = []
    let queued = 0
    let stored: (typeof transactionsTable.$inferSelect)[]

    beforeAll(async () => {
      vi.spyOn(console, 'error').mockReturnValue(undefined)
      vi.spyOn(console, 'info').mockReturnValue(undefined)
      vi.spyOn(env.NOTIFICATIONS, 'send').mockImplementation(() => {
        queued += 1
        return outcome === 'failure'
          ? Promise.reject(new Error('Queue unavailable'))
          : Promise.resolve({
              metadata: { metrics: { backlogCount: 0, backlogBytes: 0 } },
            })
      })
      const db = drizzle(env.D1)
      await db.delete(transactionsTable)
      const message = {
        raw: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(
              new TextEncoder().encode(transactionNotificationEmail),
            )
            controller.close()
          },
        }),
        forward: (address: string) => {
          forwarded.push(address)
          return Promise.resolve()
        },
      } as unknown as ForwardableEmailMessage
      await worker.email(
        message,
        { ...env, FORWARD_TO: 'forward@example.com' },
        createExecutionContext(),
      )
      stored = await db.select().from(transactionsTable)
    })

    afterAll(() => {
      vi.restoreAllMocks()
    })

    test('queue投入の成否によらずメールを転送する', () => {
      expect(forwarded).toStrictEqual(['forward@example.com'])
    })

    test('取引を保存して通知依頼を一度だけ試みる', () => {
      expect({ transactions: stored.length, queued }).toStrictEqual({
        transactions: 1,
        queued: 1,
      })
    })
  })
})

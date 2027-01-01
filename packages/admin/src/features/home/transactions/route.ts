import { Result } from '@view-router/foundation/result'
import { Hono } from 'hono'
import { d1Database } from 'src/middlewares/db'
import { consoleLogger } from 'src/middlewares/logger'

import { listRecentTransactions } from './repository'
import type { ListRecentTransactionsResponse } from './schema'
import { createListRecentTransactionsWorkflow } from './workflow'

const app = new Hono()
  .use(consoleLogger)
  .use(d1Database)
  .get('/', async (c) => {
    const db = c.get('db')
    const logger = c.get('logger')
    const workflow = createListRecentTransactionsWorkflow({
      listRecentTransactions: listRecentTransactions(db),
    })

    try {
      const response = await Result.pipe(
        Result.succeed(undefined),
        Result.andThen(workflow),
        Result.inspect((event) => {
          logger.info('最近の取引を取得しました', {
            count: event.items.length,
          })
        }),
        Result.map((event) =>
          c.json(
            {
              items: event.items.map((transaction) => ({
                id: transaction.id,
                used_at: transaction.usedAt,
                merchant_name: transaction.merchantName,
                amount: transaction.amount,
              })),
            } satisfies ListRecentTransactionsResponse,
            200,
          ),
        ),
        Result.assertSuccess,
        Result.unwrap(),
      )

      return response
    } catch (error: unknown) {
      logger.error('最近の取引取得中に予期せぬエラーが発生しました', { error })
      return c.json({ message: 'Internal Server Error' }, 500)
    }
  })

export default app

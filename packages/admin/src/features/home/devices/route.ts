import { Result } from '@view-router/foundation/result'
import { Hono } from 'hono'
import { d1Database } from 'src/middlewares/db'
import { consoleLogger } from 'src/middlewares/logger'

import { summarizeDevices } from './repository'
import type { SummarizeDevicesResponse } from './schema'
import { createSummarizeDevicesWorkflow } from './workflow'

const app = new Hono()
  .use(consoleLogger)
  .use(d1Database)
  .get('/', async (c) => {
    const db = c.get('db')
    const logger = c.get('logger')
    const workflow = createSummarizeDevicesWorkflow({
      summarizeDevices: summarizeDevices(db),
    })

    try {
      const response = await Result.pipe(
        Result.succeed(undefined),
        Result.andThen(workflow),
        Result.inspect((event) => {
          logger.info('デバイスの概要を取得しました', {
            total_count: event.totalCount,
            unsubscribed_count: event.unsubscribedCount,
          })
        }),
        Result.map((event) =>
          c.json(
            {
              total: event.totalCount,
              unsubscribed: event.unsubscribedCount,
            } satisfies SummarizeDevicesResponse,
            200,
          ),
        ),
        Result.assertSuccess,
        Result.unwrap(),
      )

      return response
    } catch (error: unknown) {
      logger.error('デバイスの概要取得中に予期せぬエラーが発生しました', {
        error,
      })
      return c.json({ message: 'Internal Server Error' }, 500)
    }
  })

export default app

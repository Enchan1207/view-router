import { dayjs } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import { Hono } from 'hono'
import { d1Database } from 'src/middlewares/db'
import { consoleLogger } from 'src/middlewares/logger'

import { countPendingRegistrations } from './repository'
import type { SummarizeRegistrationsResponse } from './schema'
import type { SummarizeRegistrationsCommand } from './workflow'
import { createSummarizeRegistrationsWorkflow } from './workflow'

const app = new Hono()
  .use(consoleLogger)
  .use(d1Database)
  .get('/', async (c) => {
    const db = c.get('db')
    const logger = c.get('logger')
    const workflow = createSummarizeRegistrationsWorkflow({
      countPendingRegistrations: countPendingRegistrations(db),
    })

    const command: SummarizeRegistrationsCommand = {
      context: { now: dayjs().timestamp() },
    }

    try {
      const response = await Result.pipe(
        Result.succeed(command),
        Result.andThen(workflow),
        Result.inspect((event) => {
          logger.info('承認待ち登録リクエストの概要を取得しました', {
            pending_count: event.pendingCount,
          })
        }),
        Result.map((event) =>
          c.json(
            {
              pending: event.pendingCount,
            } satisfies SummarizeRegistrationsResponse,
            200,
          ),
        ),
        Result.assertSuccess,
        Result.unwrap(),
      )

      return response
    } catch (error: unknown) {
      logger.error(
        '承認待ち登録リクエストの概要取得中に予期せぬエラーが発生しました',
        { error },
      )
      return c.json({ message: 'Internal Server Error' }, 500)
    }
  })

export default app

import { dayjs } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import { Hono } from 'hono'
import { d1Database } from 'src/middlewares/db'
import { consoleLogger } from 'src/middlewares/logger'

import { listRegistrations } from './repository'
import type { ListRegistrationsResponse } from './schema'
import { createListRegistrationsWorkflow } from './workflow'

const app = new Hono()
  .use(consoleLogger)
  .use(d1Database)
  .get('/', async (c) => {
    const db = c.get('db')
    const logger = c.get('logger')
    const workflow = createListRegistrationsWorkflow({
      listRegistrations: listRegistrations(db),
    })

    const now = dayjs().timestamp()

    try {
      const response = await Result.pipe(
        Result.succeed(undefined),
        Result.andThen(workflow),
        Result.inspect((event) => {
          logger.info('デバイス登録リクエスト一覧を取得しました', {
            registration_count: event.registrations.length,
          })
        }),
        Result.map((event) =>
          c.json(
            {
              now,
              items: event.registrations.map((registration) => ({
                id: registration.id,
                code: registration.code,
                state: registration.state,
                expires_at: registration.expiresAt,
              })),
            } satisfies ListRegistrationsResponse,
            200,
          ),
        ),
        Result.assertSuccess,
        Result.unwrap(),
      )

      return response
    } catch (error: unknown) {
      logger.error(
        'デバイス登録リクエスト一覧取得中に予期せぬエラーが発生しました',
        {
          error,
        },
      )
      return c.json({ message: 'Internal Server Error' }, 500)
    }
  })

export default app

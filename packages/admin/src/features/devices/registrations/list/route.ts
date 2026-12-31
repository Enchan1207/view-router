import { dayjs } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import { Hono } from 'hono'
import { d1Database } from 'src/middlewares/db'
import { consoleLogger } from 'src/middlewares/logger'
import { validator } from 'src/middlewares/validator'

import { listRegistrations } from './repository'
import type { ListRegistrationsResponse } from './schema'
import { ListQuerySchema } from './schema'
import type { ListRegistrationsCommand } from './workflow'
import { createListRegistrationsWorkflow } from './workflow'

const app = new Hono()
  .use(consoleLogger)
  .use(d1Database)
  .get(
    '/',
    validator('query', ListQuerySchema, (c) =>
      c.json({ message: 'Bad Request' }, 400),
    ),
    async (c) => {
      const db = c.get('db')
      const logger = c.get('logger')
      const query = c.req.valid('query')
      const workflow = createListRegistrationsWorkflow({
        listRegistrations: listRegistrations(db),
      })

      const command: ListRegistrationsCommand = {
        input: { pendingOnly: query.pending_only },
        context: { now: dayjs().timestamp() },
      }

      try {
        const response = await Result.pipe(
          Result.succeed(command),
          Result.andThen(workflow),
          Result.inspect((event) => {
            logger.info('デバイス登録リクエスト一覧を取得しました', {
              registration_count: event.registrations.length,
            })
          }),
          Result.map((event) =>
            c.json(
              {
                now: command.context.now,
                items: event.registrations.map((registration) => ({
                  id: registration.id,
                  code: registration.code,
                  state: registration.state,
                  expired: registration.expired,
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
    },
  )

export default app

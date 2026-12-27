import { dayjs } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import { Hono } from 'hono'
import { d1Database } from 'src/middlewares/db'
import { deviceAuth } from 'src/middlewares/device-auth'
import { consoleLogger } from 'src/middlewares/logger'
import { validator } from 'src/middlewares/validator'

import { saveAPNsToken } from './repository'
import { RegisterAPNsTokenBodySchema } from './schema'
import type { RegisterAPNsTokenCommand } from './workflow'
import { createRegisterAPNsTokenWorkflow } from './workflow'

const app = new Hono()
  .use(d1Database)
  .use(consoleLogger)
  .use(deviceAuth)
  .put('/', validator('json', RegisterAPNsTokenBodySchema), async (c) => {
    const db = c.get('db')
    const logger = c.get('logger')
    const { device } = c.get('auth')
    const { token } = c.req.valid('json')

    const workflow = createRegisterAPNsTokenWorkflow({
      saveAPNsToken: saveAPNsToken(db),
    })

    const command: RegisterAPNsTokenCommand = {
      input: { token },
      context: {
        now: dayjs().timestamp(),
        device,
      },
    }

    try {
      const response = await Result.pipe(
        Result.succeed(command),
        Result.andThen(workflow),
        Result.inspect((event) => {
          logger.info('APNsトークンを登録しました', {
            device_id: event.device.id,
          })
        }),
        Result.map(() => c.body(null, 204)),
        Result.assertSuccess,
        Result.unwrap(),
      )

      return response
    } catch (error: unknown) {
      logger.error('APNsトークンの登録中に予期せぬエラーが発生しました', {
        device_id: device.id,
        error,
      })

      return c.json({ message: 'Internal Server Error' }, 500)
    }
  })

export default app

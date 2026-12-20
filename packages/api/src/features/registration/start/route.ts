import { dayjs } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import { Hono } from 'hono'
import { dbMiddleware } from 'src/middlewares/db'

import { saveDeviceRegistration } from './repository'
import type { StartDeviceRegistrationResponse } from './schema'
import type { StartDeviceRegistrationCommand } from './workflow'
import { createStartDeviceRegistrationWorkflow } from './workflow'

const app = new Hono().use(dbMiddleware).post('/', async (c) => {
  const db = c.get('db')

  const workflow = createStartDeviceRegistrationWorkflow({
    saveDeviceRegistration: saveDeviceRegistration(db),
  })

  const command: StartDeviceRegistrationCommand = {
    context: {
      now: dayjs().timestamp(),
    },
  }

  try {
    const response = await Result.pipe(
      Result.succeed(command),
      Result.andThen(workflow),
      Result.inspect((event) => {
        console.log('デバイス登録リクエストを受理しました', {
          code: event.registration.code,
          expires_at: event.registration.expiresAt,
        })
      }),
      Result.map((event) =>
        c.json(
          {
            registration: {
              token: event.token,
              code: event.registration.code,
            },
            expires_at: event.registration.expiresAt,
          } satisfies StartDeviceRegistrationResponse,
          201,
        ),
      ),
      Result.assertSuccess,
      Result.unwrap(),
    )

    return response
  } catch (error: unknown) {
    console.error(
      'デバイス登録リクエストの受理中に予期せぬエラーが発生しました',
      { error },
    )

    return c.json({ message: 'Internal Server Error' }, 500)
  }
})

export default app

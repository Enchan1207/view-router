import {
  DeviceRegistrationAlreadyConsumedError,
  DeviceRegistrationExpiredError,
} from '@view-router/domain/device-registration/errors'
import { dayjs } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import { Hono } from 'hono'
import { d1Database } from 'src/middlewares/db'
import { consoleLogger } from 'src/middlewares/logger'
import { validator } from 'src/middlewares/validator'
import { findDeviceRegistrationByTokenHash } from 'src/repositories/device-registration'
import { match, P } from 'ts-pattern'

import { DeviceRegistrationNotFoundError } from './errors'
import type { GetDeviceRegistrationResponse } from './schema'
import { GetDeviceRegistrationHeaderSchema } from './schema'
import type { GetDeviceRegistrationCommand } from './workflow'
import { createGetDeviceRegistrationWorkflow } from './workflow'

const app = new Hono()
  .use(d1Database)
  .use(consoleLogger)
  .get(
    '/',
    validator('header', GetDeviceRegistrationHeaderSchema),
    async (c) => {
      const db = c.get('db')
      const logger = c.get('logger')
      const token = c.req.valid('header').authorization

      const workflow = createGetDeviceRegistrationWorkflow({
        findDeviceRegistration: findDeviceRegistrationByTokenHash(db),
      })

      const command: GetDeviceRegistrationCommand = {
        input: {
          token,
        },
        context: {
          now: dayjs().timestamp(),
        },
      }

      try {
        const response = await Result.pipe(
          Result.succeed(command),
          Result.andThen(workflow),
          Result.inspect((event) => {
            logger.info('デバイス登録を照会しました', {
              id: event.registration.id,
              state: event.registration.state,
              code: event.registration.code,
              expiresAt: event.registration.expiresAt,
            })
          }),
          Result.inspectError((error) => {
            logger.error('デバイス登録の照会時にエラーが発生しました', {
              error,
            })
          }),
          Result.map((event) =>
            c.json({
              state: event.registration.state,
              code: event.registration.code,
              expires_at: event.registration.expiresAt,
            } satisfies GetDeviceRegistrationResponse),
          ),
          Result.orElse((error) =>
            match(error)
              .with(
                P.instanceOf(DeviceRegistrationNotFoundError),
                P.instanceOf(DeviceRegistrationExpiredError),
                P.instanceOf(DeviceRegistrationAlreadyConsumedError),
                () => Result.succeed(c.json({ message: 'Not Found' }, 404)),
              )
              .exhaustive(),
          ),
          Result.assertSuccess,
          Result.unwrap(),
        )

        return response
      } catch (error: unknown) {
        logger.error(
          'デバイス登録の照会リクエスト中に予期せぬエラーが発生しました',
          { error },
        )

        return c.json({ message: 'Internal Server Error' }, 500)
      }
    },
  )

export default app

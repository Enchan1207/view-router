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

import {
  DeviceRegistrationCompletionConflictError,
  DeviceRegistrationNotFoundError,
} from './errors'
import { commitDeviceRegistration } from './repository'
import type { CompleteDeviceRegistrationResponse } from './schema'
import { CompleteDeviceRegistrationQuerySchema } from './schema'
import type { CompleteDeviceRegistrationCommand } from './workflow'
import { createCompleteDeviceRegistrationWorkflow } from './workflow'

const app = new Hono()
  .use(d1Database)
  .use(consoleLogger)
  .post(
    '/',
    validator('query', CompleteDeviceRegistrationQuerySchema),
    async (c) => {
      const db = c.get('db')
      const logger = c.get('logger')
      const token = c.req.valid('query').token

      c.header('Cache-Control', 'no-store')

      const workflow = createCompleteDeviceRegistrationWorkflow({
        findDeviceRegistration: findDeviceRegistrationByTokenHash(db),
        commitDeviceRegistration: commitDeviceRegistration(db),
      })

      const command: CompleteDeviceRegistrationCommand = {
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
            logger.info('デバイス登録を完了しました', {
              device_id: event.device.id,
            })
          }),
          Result.inspectError((error) => {
            logger.error('デバイス登録の完了時にエラーが発生しました', {
              error,
            })
          }),
          Result.map((event) =>
            c.json(
              {
                device_id: event.device.id,
                access_token: event.accessToken,
              } satisfies CompleteDeviceRegistrationResponse,
              201,
            ),
          ),
          Result.orElse((error) =>
            match(error)
              .with(
                P.instanceOf(DeviceRegistrationNotFoundError),
                P.instanceOf(DeviceRegistrationExpiredError),
                P.instanceOf(DeviceRegistrationAlreadyConsumedError),
                () => Result.succeed(c.json({ message: 'Not Found' }, 404)),
              )
              .with(
                P.instanceOf(DeviceRegistrationCompletionConflictError),
                () => Result.succeed(c.json({ message: 'Conflict' }, 409)),
              )
              .exhaustive(),
          ),
          Result.assertSuccess,
          Result.unwrap(),
        )

        return response
      } catch (error: unknown) {
        logger.error(
          'デバイス登録の完了リクエスト中に予期せぬエラーが発生しました',
          { error },
        )

        return c.json({ message: 'Internal Server Error' }, 500)
      }
    },
  )

export default app

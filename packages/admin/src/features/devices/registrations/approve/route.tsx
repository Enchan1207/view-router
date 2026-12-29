import {
  DeviceRegistrationAlreadyApprovedError,
  DeviceRegistrationAlreadyConsumedError,
  DeviceRegistrationExpiredError,
} from '@view-router/domain/device-registration/errors'
import { dayjs } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import { Hono } from 'hono'
import { Message } from 'src/components/ui/message'
import { d1Database } from 'src/middlewares/db'
import { consoleLogger } from 'src/middlewares/logger'
import { validator } from 'src/middlewares/validator'
import { match, P } from 'ts-pattern'

import {
  DeviceRegistrationApprovalConflictError,
  DeviceRegistrationNotFoundError,
} from './errors'
import { findRegistration, updateRegistration } from './repository'
import { ApproveRegistrationFormSchema } from './schema'
import type { ApproveRegistrationCommand } from './workflow'
import { createApproveRegistrationWorkflow } from './workflow'

const app = new Hono()
  .use(consoleLogger)
  .use(d1Database)
  .post('/', validator('form', ApproveRegistrationFormSchema), async (c) => {
    const db = c.get('db')
    const logger = c.get('logger')
    const workflow = createApproveRegistrationWorkflow({
      findRegistration: findRegistration(db),
      updateRegistration: updateRegistration(db),
    })

    const command: ApproveRegistrationCommand = {
      input: c.req.valid('form'),
      context: {
        now: dayjs().timestamp(),
      },
    }

    try {
      const response = await Result.pipe(
        Result.succeed(command),
        Result.andThen(workflow),
        Result.inspect((event) => {
          logger.info('デバイス登録を承認しました', {
            registration_id: event.id,
          })
        }),
        Result.inspectError((error) => {
          logger.error('デバイス登録承認時にエラーが発生しました', { error })
        }),
        Result.map(() => c.redirect('/devices', 303)),
        Result.orElse((error) =>
          match(error)
            .with(P.instanceOf(DeviceRegistrationNotFoundError), () => {
              c.status(404)
              return Result.succeed(
                c.render(<Message message={error.message} />, {
                  title: 'デバイス登録を承認できませんでした',
                }),
              )
            })
            .with(
              P.instanceOf(DeviceRegistrationApprovalConflictError),
              P.instanceOf(DeviceRegistrationAlreadyApprovedError),
              P.instanceOf(DeviceRegistrationAlreadyConsumedError),
              P.instanceOf(DeviceRegistrationExpiredError),
              () => {
                c.status(409)
                return Result.succeed(
                  c.render(<Message message={error.message} />, {
                    title: 'デバイス登録を承認できませんでした',
                  }),
                )
              },
            )
            .exhaustive(),
        ),
        Result.assertSuccess,
        Result.unwrap(),
      )

      return response
    } catch (error: unknown) {
      logger.error('デバイス登録承認中に予期せぬエラーが発生しました', {
        error,
      })
      c.status(500)
      return c.render(
        <Message message="デバイス登録を承認できませんでした" />,
        {
          title: 'Internal Server Error',
        },
      )
    }
  })

export default app

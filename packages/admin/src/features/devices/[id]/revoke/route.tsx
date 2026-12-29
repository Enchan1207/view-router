import { Result } from '@view-router/foundation/result'
import { Hono } from 'hono'
import { Message } from 'src/components/ui/message'
import { d1Database } from 'src/middlewares/db'
import { consoleLogger } from 'src/middlewares/logger'
import { validator } from 'src/middlewares/validator'
import { match, P } from 'ts-pattern'

import { DeviceNotFoundError } from './errors'
import { deleteDevice } from './repository'
import { RevokeDeviceParamSchema } from './schema'
import type { RevokeDeviceCommand } from './workflow'
import { createRevokeDeviceWorkflow } from './workflow'

const app = new Hono()
  .use(consoleLogger)
  .use(d1Database)
  .post('/', validator('param', RevokeDeviceParamSchema), async (c) => {
    const db = c.get('db')
    const logger = c.get('logger')
    const workflow = createRevokeDeviceWorkflow({
      deleteDevice: deleteDevice(db),
    })

    const command: RevokeDeviceCommand = {
      input: c.req.valid('param'),
    }

    try {
      const response = await Result.pipe(
        Result.succeed(command),
        Result.andThen(workflow),
        Result.inspect((event) => {
          logger.info('デバイスを削除しました', {
            device_id: event.id,
          })
        }),
        Result.inspectError((error) => {
          logger.error('デバイス解除時にエラーが発生しました', { error })
        }),
        Result.map(() => c.redirect('/devices', 303)),
        Result.orElse((error) =>
          match(error)
            .with(P.instanceOf(DeviceNotFoundError), () => {
              c.status(404)
              return Result.succeed(
                c.render(<Message message={error.message} />, {
                  title: 'デバイスを解除できませんでした',
                }),
              )
            })
            .exhaustive(),
        ),
        Result.assertSuccess,
        Result.unwrap(),
      )

      return response
    } catch (error: unknown) {
      logger.error('デバイス解除中に予期せぬエラーが発生しました', { error })
      c.status(500)
      return c.render(<Message message="デバイスを解除できませんでした" />, {
        title: 'Internal Server Error',
      })
    }
  })

export default app

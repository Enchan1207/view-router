import { Result } from '@view-router/foundation/result'
import { Hono } from 'hono'
import { Message } from 'src/components/ui/message'
import { d1Database } from 'src/middlewares/db'
import { consoleLogger } from 'src/middlewares/logger'
import { validator } from 'src/middlewares/validator'

import { deleteDevice } from './repository'
import { RevokeDeviceParamSchema } from './schema'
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

    try {
      const result = await workflow({ input: c.req.valid('param') })

      if (Result.isFailure(result)) {
        c.status(404)
        return c.render(<Message message={result.error.message} />, {
          title: 'デバイスを解除できませんでした',
        })
      }

      return c.redirect('/devices', 303)
    } catch (error: unknown) {
      logger.error('デバイス解除中に予期せぬエラーが発生しました', error)
      c.status(500)
      return c.render(<Message message="デバイスを解除できませんでした" />, {
        title: 'Internal Server Error',
      })
    }
  })

export default app

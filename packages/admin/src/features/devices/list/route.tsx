import { Result } from '@view-router/foundation/result'
import { Hono } from 'hono'
import { Message } from 'src/components/ui/message'
import { d1Database } from 'src/middlewares/db'
import { consoleLogger } from 'src/middlewares/logger'
import { validator } from 'src/middlewares/validator'

import { listDevices } from './repository'
import { ListQuerySchema } from './schema'
import { DeviceListView } from './view'
import type { ListDevicesCommand } from './workflow'
import { createListDevicesWorkflow } from './workflow'

const app = new Hono()
  .use(consoleLogger)
  .use(d1Database)
  .get('/', validator('query', ListQuerySchema), async (c) => {
    const db = c.get('db')
    const logger = c.get('logger')
    const query = c.req.valid('query')
    const listDevicesWorkflow = createListDevicesWorkflow({
      listDevices: listDevices(db),
    })

    const listDevicesCommand: ListDevicesCommand = {
      input: { subscribed: query.subscribed },
    }

    try {
      const response = await Result.pipe(
        Result.succeed(listDevicesCommand),
        Result.andThen(listDevicesWorkflow),
        Result.inspect((event) => {
          logger.info('デバイス一覧を取得しました', {
            device_count: event.devices.length,
          })
        }),
        Result.map((event) =>
          c.render(
            <DeviceListView
              devices={event.devices}
              subscribed={query.subscribed}
            />,
            {
              title: 'デバイス管理',
            },
          ),
        ),
        Result.unwrap(),
      )

      return response
    } catch (error: unknown) {
      logger.error('デバイス管理画面の取得中に予期せぬエラーが発生しました', {
        error,
      })
      c.status(500)
      return c.render(
        <Message message="デバイス管理画面を取得できませんでした" />,
        {
          title: 'Internal Server Error',
        },
      )
    }
  })

export default app

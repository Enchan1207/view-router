import { dayjs } from '@view-router/foundation/date'
import { Hono } from 'hono'
import { Message } from 'src/components/ui/message'
import { d1Database } from 'src/middlewares/db'
import { consoleLogger } from 'src/middlewares/logger'

import { listDevices, listRegistrations } from './repository'
import { DeviceListView } from './view'
import { createListDevicesWorkflow } from './workflow'

const app = new Hono()
  .use(consoleLogger)
  .use(d1Database)
  .get('/', async (c) => {
    const db = c.get('db')
    const logger = c.get('logger')
    const workflow = createListDevicesWorkflow({
      listDevices: listDevices(db),
      listRegistrations: listRegistrations(db),
    })

    try {
      const event = await workflow({ context: { now: dayjs().timestamp() } })

      return c.render(<DeviceListView {...event} />, { title: 'デバイス管理' })
    } catch (error: unknown) {
      logger.error('デバイス一覧取得中に予期せぬエラーが発生しました', error)
      c.status(500)
      return c.render(
        <Message message="デバイス一覧を取得できませんでした" />,
        {
          title: 'Internal Server Error',
        },
      )
    }
  })

export default app

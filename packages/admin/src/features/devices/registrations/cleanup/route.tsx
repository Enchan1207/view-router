import { dayjs } from '@view-router/foundation/date'
import { Hono } from 'hono'
import { Message } from 'src/components/ui/message'
import { d1Database } from 'src/middlewares/db'
import { consoleLogger } from 'src/middlewares/logger'

import { deleteExpiredRegistrations } from './repository'
import { createCleanupRegistrationsWorkflow } from './workflow'

const app = new Hono()
  .use(consoleLogger)
  .use(d1Database)
  .post('/', async (c) => {
    const db = c.get('db')
    const logger = c.get('logger')
    const workflow = createCleanupRegistrationsWorkflow({
      deleteExpiredRegistrations: deleteExpiredRegistrations(db),
    })

    try {
      const event = await workflow({ context: { now: dayjs().timestamp() } })
      logger.info('期限切れデバイス登録を削除しました', {
        count: event.count,
      })
      return c.redirect('/devices', 303)
    } catch (error: unknown) {
      logger.error(
        '期限切れデバイス登録削除中に予期せぬエラーが発生しました',
        error,
      )
      c.status(500)
      return c.render(
        <Message message="期限切れ登録を削除できませんでした" />,
        {
          title: 'Internal Server Error',
        },
      )
    }
  })

export default app

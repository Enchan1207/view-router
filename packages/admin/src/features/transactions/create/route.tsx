import { dayjs } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import { Hono } from 'hono'
import { Message } from 'src/components/ui/message'
import { createNotificationPublisher } from 'src/external/notification-queue'
import { NotificationPublishError } from 'src/lib/notification-publisher/errors'
import { d1Database } from 'src/middlewares/db'
import { consoleLogger } from 'src/middlewares/logger'
import { validator } from 'src/middlewares/validator'

import { saveTransaction } from './repository'
import { CreateTransactionFormSchema } from './schema'
import type { CreateTransactionCommand } from './workflow'
import { createCreateTransactionWorkflow } from './workflow'

const app = new Hono()
  .use(consoleLogger)
  .use(d1Database)
  .post('/', validator('form', CreateTransactionFormSchema), async (c) => {
    const logger = c.get('logger')
    const command: CreateTransactionCommand = {
      input: c.req.valid('form'),
      context: { now: dayjs().timestamp() },
    }

    try {
      const workflow = createCreateTransactionWorkflow({
        saveTransaction: saveTransaction(c.get('db')),
        publishNotification: createNotificationPublisher(c.env.NOTIFICATIONS),
      })
      return await Result.pipe(
        workflow(command),
        Result.inspect((event) => {
          logger.info('利用記録を作成して通知を依頼しました', {
            transactionId: event.transaction.id,
          })
        }),
        Result.map(() => c.redirect('/transactions', 303)),
        Result.assertSuccess,
        Result.unwrap(),
      )
    } catch (error: unknown) {
      logger.error('利用記録の作成中に予期せぬエラーが発生しました', { error })
      c.status(500)
      return c.render(
        <Message
          message={
            error instanceof NotificationPublishError
              ? '利用記録は保存されましたが、通知を依頼できませんでした'
              : '利用記録を作成できませんでした'
          }
        />,
        { title: 'Internal Server Error' },
      )
    }
  })

export default app

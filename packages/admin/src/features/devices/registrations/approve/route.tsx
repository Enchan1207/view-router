import { dayjs } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import { Hono } from 'hono'
import { Message } from 'src/components/ui/message'
import { d1Database } from 'src/middlewares/db'
import { consoleLogger } from 'src/middlewares/logger'
import { validator } from 'src/middlewares/validator'

import { RegistrationNotFoundError } from './errors'
import { findRegistration, updateRegistration } from './repository'
import { ApproveRegistrationFormSchema } from './schema'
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

    try {
      const result = await workflow({
        input: c.req.valid('form'),
        context: { now: dayjs().timestamp() },
      })

      if (Result.isFailure(result)) {
        c.status(result.error instanceof RegistrationNotFoundError ? 404 : 409)
        return c.render(<Message message={result.error.message} />, {
          title: 'デバイス登録を承認できませんでした',
        })
      }

      return c.redirect('/devices', 303)
    } catch (error: unknown) {
      logger.error('デバイス登録承認中に予期せぬエラーが発生しました', error)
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

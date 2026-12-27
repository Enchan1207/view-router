import { Hono } from 'hono'
import { deviceAuth } from 'src/middlewares/device-auth'
import { consoleLogger } from 'src/middlewares/logger'
import { validator } from 'src/middlewares/validator'

import { findTransaction } from './repository'
import { TransactionParamSchema } from './schema'
import { createGetTransactionWorkflow } from './workflow'

const app = new Hono()
  .use(consoleLogger)
  .use(deviceAuth)
  .get('/', validator('param', TransactionParamSchema), async (c) => {
    try {
      const transaction = await createGetTransactionWorkflow({
        find: findTransaction(c.get('db')),
      })({ input: c.req.valid('param') })
      if (transaction === undefined) {
        return c.json({ message: 'Not Found' }, 404)
      }
      return c.json(transaction, 200)
    } catch (error: unknown) {
      c.get('logger').error('利用記録の取得中に予期せぬエラーが発生しました', {
        error,
      })
      return c.json({ message: 'Internal Server Error' }, 500)
    }
  })

export default app

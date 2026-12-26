import { Hono } from 'hono'
import { deviceAuth } from 'src/middlewares/device-auth'
import { consoleLogger } from 'src/middlewares/logger'
import { validator } from 'src/middlewares/validator'

import { findTransaction, listTransactions } from './repository'
import { ListQuerySchema, TransactionParamSchema } from './schema'
import {
  createGetTransactionWorkflow,
  createListTransactionsWorkflow,
} from './workflow'

const app = new Hono()
  .use(consoleLogger)
  .use(deviceAuth)
  .get('/', validator('query', ListQuerySchema), async (c) => {
    const query = c.req.valid('query')
    try {
      const result = await createListTransactionsWorkflow({
        list: listTransactions(c.get('db')),
      })({ input: query })
      if (!result.ok) {
        return c.json({ message: 'Bad Request' }, 400)
      }
      return c.json(
        {
          items: result.items,
          nextCursor:
            result.nextCursor === null
              ? null
              : btoa(JSON.stringify(result.nextCursor)),
        },
        200,
      )
    } catch (error: unknown) {
      c.get('logger').error(
        '利用記録の一覧取得中に予期せぬエラーが発生しました',
        { error },
      )
      return c.json({ message: 'Internal Server Error' }, 500)
    }
  })
  .get('/:id', validator('param', TransactionParamSchema), async (c) => {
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

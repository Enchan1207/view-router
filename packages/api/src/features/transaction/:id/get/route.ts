import { Result } from '@view-router/foundation/result'
import { Hono } from 'hono'
import { deviceAuth } from 'src/middlewares/device-auth'
import { consoleLogger } from 'src/middlewares/logger'
import { validator } from 'src/middlewares/validator'
import { match, P } from 'ts-pattern'

import { TransactionNotFoundError } from './errors'
import { getTransaction } from './repository'
import type { GetTransactionResponse } from './schema'
import { TransactionParamSchema } from './schema'
import type { GetTransactionCommand } from './workflow'
import { createGetTransactionWorkflow } from './workflow'

const app = new Hono()
  .use(consoleLogger)
  .use(deviceAuth)
  .get('/', validator('param', TransactionParamSchema), async (c) => {
    const db = c.get('db')
    const logger = c.get('logger')

    const workflow = createGetTransactionWorkflow({
      getTransaction: getTransaction(db),
    })

    const command: GetTransactionCommand = {
      input: c.req.valid('param'),
    }

    try {
      const response = await Result.pipe(
        Result.succeed(command),
        Result.andThen(workflow),
        Result.inspect((event) => {
          logger.info('利用記録を取得しました', {
            id: event.transaction.id,
          })
        }),
        Result.inspectError((error) => {
          logger.error('利用記録の取得時にエラーが発生しました', {
            id: command.input.id,
            error,
          })
        }),
        Result.map((event) =>
          c.json(
            {
              id: event.transaction.id,
              used_at: event.transaction.usedAt,
              amount: event.transaction.amount,
              merchant_name: event.transaction.merchantName,
              created_at: event.transaction.createdAt,
            } satisfies GetTransactionResponse,
            200,
          ),
        ),
        Result.orElse((error) =>
          match(error)
            .with(P.instanceOf(TransactionNotFoundError), () =>
              Result.succeed(c.json({ message: 'Not Found' }, 404)),
            )
            .exhaustive(),
        ),
        Result.assertSuccess,
        Result.unwrap(),
      )

      return response
    } catch (error: unknown) {
      logger.error('利用記録の取得中に予期せぬエラーが発生しました', {
        error,
      })
      return c.json({ message: 'Internal Server Error' }, 500)
    }
  })

export default app

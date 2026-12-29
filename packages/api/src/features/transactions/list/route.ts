import { createCursorCodec } from '@view-router/foundation/cursor'
import { CursorDecodeError } from '@view-router/foundation/cursor/errors'
import { Result } from '@view-router/foundation/result'
import { Hono } from 'hono'
import { deviceAuth } from 'src/middlewares/device-auth'
import { consoleLogger } from 'src/middlewares/logger'
import { validator } from 'src/middlewares/validator'
import { match, P } from 'ts-pattern'

import { ValidationError } from './errors'
import { listTransactions } from './repository'
import type { ListTransactionsResponse } from './schema'
import { ListQuerySchema, TransactionCursorSchema } from './schema'
import type { ListTransactionsCommand } from './workflow'
import { createListTransactionsWorkflow } from './workflow'

const transactionCursor = createCursorCodec(TransactionCursorSchema)

const app = new Hono()
  .use(consoleLogger)
  .use(deviceAuth)
  .get('/', validator('query', ListQuerySchema), async (c) => {
    const db = c.get('db')
    const logger = c.get('logger')
    const query = c.req.valid('query')

    const workflow = createListTransactionsWorkflow({
      list: listTransactions(db),
    })

    try {
      const response = await Result.pipe(
        transactionCursor.decode(query.cursor),
        Result.map((cursor): ListTransactionsCommand => ({
          input: {
            from: query.from,
            to: query.to,
            limit: query.limit,
            cursor,
          },
        })),
        Result.andThen(workflow),
        Result.inspect((event) => {
          logger.info('利用記録の一覧を取得しました', {
            count: event.items.length,
            hasMore: event.nextCursor !== null,
          })
        }),
        Result.inspectError((error) => {
          logger.error('利用記録の一覧取得時にエラーが発生しました', { error })
        }),
        Result.map((event) =>
          c.json(
            {
              items: event.items.map((transaction) => ({
                id: transaction.id,
                used_at: transaction.usedAt,
                amount: transaction.amount,
                merchant_name: transaction.merchantName,
                created_at: transaction.createdAt,
              })),
              next_cursor: transactionCursor.encode(event.nextCursor),
            } satisfies ListTransactionsResponse,
            200,
          ),
        ),
        Result.orElse((error) =>
          match(error)
            .with(
              P.instanceOf(ValidationError),
              P.instanceOf(CursorDecodeError),
              () => Result.succeed(c.json({ message: 'Bad Request' }, 400)),
            )
            .exhaustive(),
        ),
        Result.assertSuccess,
        Result.unwrap(),
      )

      return response
    } catch (error: unknown) {
      logger.error('利用記録の一覧取得中に予期せぬエラーが発生しました', {
        error,
      })
      return c.json({ message: 'Internal Server Error' }, 500)
    }
  })

export default app

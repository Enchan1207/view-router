import { createCursorCodec } from '@view-router/foundation/cursor'
import { CursorDecodeError } from '@view-router/foundation/cursor/errors'
import { Result } from '@view-router/foundation/result'
import { Hono } from 'hono'
import { Message } from 'src/components/ui/message'
import { d1Database } from 'src/middlewares/db'
import { consoleLogger } from 'src/middlewares/logger'
import { validator } from 'src/middlewares/validator'
import { match, P } from 'ts-pattern'

import { ValidationError } from './errors'
import { listTransactions } from './repository'
import { ListQuerySchema, TransactionCursorSchema } from './schema'
import { TransactionListView } from './view'
import type { ListTransactionsCommand } from './workflow'
import { createListTransactionsWorkflow } from './workflow'

const transactionCursor = createCursorCodec(TransactionCursorSchema)

const app = new Hono()
  .use(consoleLogger)
  .use(d1Database)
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
          c.render(
            <TransactionListView
              items={event.items}
              from={query.from}
              to={query.to}
              limit={query.limit}
              cursor={query.cursor}
              nextCursor={transactionCursor.encode(event.nextCursor)}
            />,
            { title: '取引履歴' },
          ),
        ),
        Result.orElse((error) =>
          match(error)
            .with(
              P.instanceOf(ValidationError),
              P.instanceOf(CursorDecodeError),
              () => {
                c.status(400)
                return Result.succeed(
                  c.render(<Message message="検索条件が不正です" />, {
                    title: 'Bad Request',
                  }),
                )
              },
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
      c.status(500)
      return c.render(<Message message="利用記録を取得できませんでした" />, {
        title: 'Internal Server Error',
      })
    }
  })

export default app

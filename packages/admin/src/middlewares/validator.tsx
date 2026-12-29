import { sValidator } from '@hono/standard-validator'
import type { StandardSchemaV1 } from '@standard-schema/spec'
import { Message } from 'src/components/message'

export const queryValidator = <Schema extends StandardSchemaV1>(
  schema: Schema,
) =>
  sValidator('query', schema, (result, c) => {
    if (!result.success) {
      c.status(400)
      return c.render(<Message message="入力内容が不正です" />, {
        title: 'Bad Request',
      })
    }

    return undefined
  })

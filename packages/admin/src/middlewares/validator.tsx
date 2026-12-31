import { sValidator } from '@hono/standard-validator'
import type { StandardSchemaV1 } from '@standard-schema/spec'
import type { ValidationTargets } from 'hono'
import { Message } from 'src/components/ui/message'

export const validator = <
  Schema extends StandardSchemaV1,
  // oxlint-disable-next-line typescript/no-unnecessary-type-parameters -- Target は sValidator の戻り値へ伝わり、c.req.valid() の型推論に必要
  Target extends keyof ValidationTargets,
>(
  target: Target,
  schema: Schema,
) =>
  sValidator(target, schema, (result, c) => {
    if (!result.success) {
      c.status(400)
      return c.render(<Message message="入力内容が不正です" />, {
        title: 'Bad Request',
      })
    }

    return undefined
  })

export const jsonQueryValidator = <Schema extends StandardSchemaV1>(
  schema: Schema,
) =>
  sValidator('query', schema, (result, c) => {
    if (!result.success) {
      return c.json({ message: 'Bad Request' }, 400)
    }

    return undefined
  })

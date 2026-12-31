import { sValidator } from '@hono/standard-validator'
import type { StandardSchemaV1 } from '@standard-schema/spec'
import type { Context, ValidationTargets } from 'hono'
import { Message } from 'src/components/ui/message'

type ValidationErrorHandler = (c: Context) => Response | Promise<Response>

const defaultErrorHandler: ValidationErrorHandler = (c) => {
  c.status(400)
  return c.render(<Message message="入力内容が不正です" />, {
    title: 'Bad Request',
  })
}

export const validator = <
  Schema extends StandardSchemaV1,
  // oxlint-disable-next-line typescript/no-unnecessary-type-parameters -- Target は sValidator の戻り値へ伝わり、c.req.valid() の型推論に必要
  Target extends keyof ValidationTargets,
>(
  target: Target,
  schema: Schema,
  onError: ValidationErrorHandler = defaultErrorHandler,
) =>
  sValidator(target, schema, (result, c) => {
    if (!result.success) {
      return onError(c)
    }

    return undefined
  })

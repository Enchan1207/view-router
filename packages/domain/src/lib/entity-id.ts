import type { Ulid } from '@view-router/foundation/ulid'
import { ulid, UlidSchema } from '@view-router/foundation/ulid'
import * as v from 'valibot'

type EntityId<Prefix extends string> = `${Prefix}_${Ulid}`

const defineEntityIdSchema = <const Prefix extends string>(prefix: Prefix) =>
  v.pipe(
    v.string(),
    v.guard((input): input is EntityId<Prefix> => {
      const delimiter = `${prefix}_`

      if (!input.startsWith(delimiter)) {
        return false
      }

      if (!v.is(UlidSchema, input.slice(delimiter.length))) {
        return false
      }

      return true
    }),
  )

export const defineEntityId = <const Prefix extends string>(prefix: Prefix) => {
  const schema = defineEntityIdSchema<Prefix>(prefix)
  const factory = (): EntityId<Prefix> => `${prefix}_${ulid()}`

  return { schema, factory }
}

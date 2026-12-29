import { TransactionIdSchema } from '@view-router/domain/transaction'
import { TimestampSchema } from '@view-router/foundation/date'
import * as v from 'valibot'

const DateSchema = v.pipe(v.string(), v.regex(/^\d{4}-\d{2}-\d{2}$/u))
const OptionalDateSchema = v.optional(
  v.pipe(
    v.union([DateSchema, v.literal('')]),
    v.transform((value) => (value === '' ? undefined : value)),
  ),
)

export const TransactionCursorSchema = v.object({
  usedAt: TimestampSchema,
  id: TransactionIdSchema,
})

export const ListQuerySchema = v.object({
  from: OptionalDateSchema,
  to: OptionalDateSchema,
  limit: v.optional(
    v.pipe(
      v.string(),
      v.regex(/^\d+$/u),
      v.transform(Number),
      v.integer(),
      v.minValue(1),
      v.maxValue(100),
    ),
    '20',
  ),
  cursor: v.optional(v.string()),
})

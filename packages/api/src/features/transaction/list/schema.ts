import { TransactionIdSchema } from '@view-router/domain/transaction'
import { TimestampSchema } from '@view-router/foundation/date'
import * as v from 'valibot'

const DateSchema = v.pipe(v.string(), v.regex(/^\d{4}-\d{2}-\d{2}$/u))

const CursorValueSchema = v.object({
  usedAt: TimestampSchema,
  id: TransactionIdSchema,
})
const CursorSchema = v.pipe(
  v.string(),
  v.transform((input) => {
    try {
      return JSON.parse(atob(input)) as unknown
    } catch {
      return null
    }
  }),
  CursorValueSchema,
)

export const ListQuerySchema = v.object({
  from: v.optional(DateSchema),
  to: v.optional(DateSchema),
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
  cursor: v.optional(CursorSchema),
})

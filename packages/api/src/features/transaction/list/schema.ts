import { TransactionIdSchema } from '@view-router/domain/transaction'
import { TimestampSchema } from '@view-router/foundation/date'
import * as v from 'valibot'

const DateSchema = v.pipe(v.string(), v.regex(/^\d{4}-\d{2}-\d{2}$/u))

export const TransactionCursorSchema = v.object({
  usedAt: TimestampSchema,
  id: TransactionIdSchema,
})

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
  cursor: v.optional(v.string()),
})

const ListTransactionsResponseSchema = v.object({
  items: v.array(
    v.object({
      id: TransactionIdSchema,
      used_at: TimestampSchema,
      amount: v.number(),
      merchant_name: v.string(),
      created_at: TimestampSchema,
    }),
  ),
  next_cursor: v.nullable(v.string()),
})
export type ListTransactionsResponse = v.InferOutput<
  typeof ListTransactionsResponseSchema
>

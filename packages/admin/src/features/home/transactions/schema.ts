import { TransactionIdSchema } from '@view-router/domain/transaction'
import { TimestampSchema } from '@view-router/foundation/date'
import * as v from 'valibot'

const ListRecentTransactionsResponseSchema = v.object({
  items: v.array(
    v.object({
      id: TransactionIdSchema,
      used_at: TimestampSchema,
      merchant_name: v.string(),
      amount: v.number(),
    }),
  ),
})

export type ListRecentTransactionsResponse = v.InferOutput<
  typeof ListRecentTransactionsResponseSchema
>

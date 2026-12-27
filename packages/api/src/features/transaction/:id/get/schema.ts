import { TransactionIdSchema } from '@view-router/domain/transaction'
import { TimestampSchema } from '@view-router/foundation/date'
import * as v from 'valibot'

export const TransactionParamSchema = v.object({ id: TransactionIdSchema })

const GetTransactionResponseSchema = v.object({
  id: TransactionIdSchema,
  used_at: TimestampSchema,
  amount: v.number(),
  merchant_name: v.string(),
  created_at: TimestampSchema,
})
export type GetTransactionResponse = v.InferOutput<
  typeof GetTransactionResponseSchema
>

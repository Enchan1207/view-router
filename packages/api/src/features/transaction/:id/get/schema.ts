import { TransactionIdSchema } from '@view-router/domain/transaction'
import * as v from 'valibot'

import { TransactionResponseSchema } from '../../schema'

export const TransactionParamSchema = v.object({ id: TransactionIdSchema })

const GetTransactionResponseSchema = TransactionResponseSchema
export type GetTransactionResponse = v.InferOutput<
  typeof GetTransactionResponseSchema
>

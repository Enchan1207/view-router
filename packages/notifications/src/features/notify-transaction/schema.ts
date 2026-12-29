import { TransactionIdSchema } from '@view-router/domain/transaction'
import * as v from 'valibot'

export const NotificationMessageSchema = v.object({
  transactionId: TransactionIdSchema,
})

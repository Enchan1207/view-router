import { TransactionIdSchema } from '@view-router/domain/transaction'
import * as v from 'valibot'

export const TransactionParamSchema = v.object({ id: TransactionIdSchema })

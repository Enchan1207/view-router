import type { Timestamp } from '@view-router/foundation/date'
import type * as v from 'valibot'

import { defineEntityId } from '../../lib/entity-id'

const entityId = defineEntityId('TRANSACTION')

export const TransactionIdSchema = entityId.schema
export type TransactionId = v.InferOutput<typeof TransactionIdSchema>
export const createTransactionId = entityId.factory

/** 利用通知に基づく利用記録。確定明細ではない。 */
export type Transaction = {
  id: TransactionId
  usedAt: Timestamp
  amount: number
  merchantName: string
  createdAt: Timestamp
}

export type TransactionCursor = {
  usedAt: Timestamp
  id: TransactionId
}

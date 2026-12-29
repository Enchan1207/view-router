import type { Timestamp } from '@view-router/foundation/date'

import type { Transaction } from '.'
import { createTransactionId } from '.'

export const createTransaction =
  (now: Timestamp) =>
  (input: {
    usedAt: Timestamp
    amount: number
    merchantName: string
  }): Transaction => ({
    id: createTransactionId(),
    usedAt: input.usedAt,
    amount: input.amount,
    merchantName: input.merchantName,
    createdAt: now,
  })

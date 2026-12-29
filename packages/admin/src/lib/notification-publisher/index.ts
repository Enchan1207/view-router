import type { TransactionId } from '@view-router/domain/transaction'

export type NotificationPublisher = (
  transactionId: TransactionId,
) => Promise<void>

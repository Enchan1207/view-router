import type { TransactionId } from '@view-router/domain/transaction'
import type { NotificationPublisher } from 'src/lib/notification-publisher'
import { NotificationPublishError } from 'src/lib/notification-publisher/errors'

export const createNotificationPublisher =
  (queue: Queue<{ transactionId: TransactionId }>): NotificationPublisher =>
  async (transactionId) => {
    try {
      await queue.send({ transactionId })
    } catch (error: unknown) {
      throw new NotificationPublishError('通知Queueへの投入に失敗しました', {
        cause: error,
      })
    }
  }

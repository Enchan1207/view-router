import type { APNsToken } from '@view-router/domain/device'
import type { TransactionId } from '@view-router/domain/transaction'
import type { Result } from '@view-router/foundation/result'

import type {
  APNsNotificationRejectedError,
  APNsTokenExpiredError,
} from './errors'

export type NotificationAccepted = {
  apnsId: string
}

export type PushNotificationSender = (
  transactionId: TransactionId,
  destination: APNsToken,
) => Result.ResultAsync<
  NotificationAccepted,
  APNsTokenExpiredError | APNsNotificationRejectedError
>

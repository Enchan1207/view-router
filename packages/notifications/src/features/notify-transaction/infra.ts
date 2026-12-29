import type { SubscribedDevice } from '@view-router/domain/device'
import type { TransactionId } from '@view-router/domain/transaction'
import type { Logger } from '@view-router/foundation/logger'
import { Result } from '@view-router/foundation/result'
import type { PushNotificationSender } from 'src/lib/push-notification-sender'

export const sendPushNotification =
  (sender: PushNotificationSender, logger: Logger) =>
  async (props: {
    transactionId: TransactionId
    destinations: SubscribedDevice[]
  }) => {
    const results = await Promise.allSettled(
      props.destinations.map(async (device) => {
        const result = await sender(props.transactionId, device.apnsToken)
        if (Result.isFailure(result)) {
          logger.error('プッシュ通知が拒否されました', {
            transactionId: props.transactionId,
            deviceId: device.id,
            error: result.error,
          })
          return false
        }
        return true
      }),
    )

    let sent = 0
    let failed = 0
    let retryRequired = false
    for (const [index, result] of results.entries()) {
      if (result.status === 'rejected') {
        logger.error('プッシュ通知の送信中に予期せぬエラーが発生しました', {
          transactionId: props.transactionId,
          deviceId: props.destinations[index]?.id,
          error: result.reason as unknown,
        })
        failed += 1
        retryRequired = true
      } else if (result.value) {
        sent += 1
      } else {
        failed += 1
      }
    }
    return { sent, failed, retryRequired }
  }

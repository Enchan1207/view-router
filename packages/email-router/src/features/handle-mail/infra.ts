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
    const sendResults = await Promise.allSettled(
      props.destinations.map(async (device) => {
        const result = await sender(props.transactionId, device.apnsToken)

        if (Result.isFailure(result)) {
          logger.error('プッシュ通知の送信に失敗しました', result.error)
          return undefined
        }

        return {
          deviceId: device.id,
          apnsId: result.value.apnsId,
        }
      }),
    )

    const result = sendResults
      .map((sendResult) => {
        if (sendResult.status === 'rejected') {
          logger.error(
            'プッシュ通知の送信中に予期せぬエラーが発生しました',
            sendResult.reason,
          )
          return undefined
        }

        if (sendResult.value === undefined) {
          return undefined
        }

        return sendResult.value
      })
      .filter((entry) => entry !== undefined)

    return result
  }

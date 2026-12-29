import type { Logger } from '@view-router/foundation/logger'
import { Result } from '@view-router/foundation/result'
import { drizzle } from 'drizzle-orm/d1'
import type { APNsClientConfig } from 'src/external/apns-client'
import { createAPNsClient } from 'src/external/apns-client'
import * as v from 'valibot'

import { sendPushNotification } from './infra'
import { listAllSubscribedDevice } from './repository'
import { NotificationMessageSchema } from './schema'
import { createNotifyTransactionWorkflow } from './workflow'

type Props = { logger: Logger; db: D1Database; apnsConfig: APNsClientConfig }

export const createNotificationHandler =
  ({ logger, db, apnsConfig }: Props) =>
  async (body: unknown): Promise<'ack' | 'retry'> => {
    const parsed = v.safeParse(NotificationMessageSchema, body)
    if (!parsed.success) {
      logger.error('通知メッセージが不正です', { issues: parsed.issues })
      return 'ack'
    }

    try {
      const workflow = createNotifyTransactionWorkflow({
        listAllSubscribedDevice: listAllSubscribedDevice(drizzle(db)),
        sendPushNotification: sendPushNotification(
          createAPNsClient(apnsConfig),
          logger,
        ),
      })
      const event = await Result.pipe(
        workflow({ input: parsed.output }),
        Result.assertSuccess,
        Result.unwrap(),
      )
      logger.info('通知メッセージを処理しました', event)
      return event.retryRequired ? 'retry' : 'ack'
    } catch (error: unknown) {
      logger.error('通知メッセージの処理中に予期せぬエラーが発生しました', {
        transactionId: parsed.output.transactionId,
        error,
      })
      return 'retry'
    }
  }

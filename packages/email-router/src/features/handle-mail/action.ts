import {
  EmailSenderNotAllowedError,
  TransactionExtractionError,
} from '@view-router/domain/email/errors'
import { dayjs } from '@view-router/foundation/date'
import { ActionUnexpectedError } from '@view-router/foundation/errors/action'
import type { Logger } from '@view-router/foundation/logger'
import { Result } from '@view-router/foundation/result'
import { drizzle } from 'drizzle-orm/d1'
import type { APNsClientConfig } from 'src/external/apns-client'
import { createAPNsClient } from 'src/external/apns-client'
import { parseEmail } from 'src/lib/mail-parser'
import { EmailParseError } from 'src/lib/mail-parser/errors'
import { match, P } from 'ts-pattern'

import { sendPushNotification } from './infra'
import { listAllSubscribedDevice, saveTransaction } from './repository'
import type { HandleEmailCommand } from './workflow'
import { createHandleEmailWorkflow } from './workflow'

type Props = {
  logger: Logger
  db: D1Database
  apnsConfig: APNsClientConfig
}

export const createEmailHandler =
  ({ logger, db, apnsConfig }: Props) =>
  async (raw: ReadableStream<Uint8Array>): Promise<void> => {
    const now = dayjs()

    const database = drizzle(db)
    const sender = createAPNsClient(apnsConfig)
    const workflow = createHandleEmailWorkflow({
      parseMail: parseEmail,
      saveTransaction: saveTransaction(database),
      listAllSubscribedDevice: listAllSubscribedDevice(database),
      sendPushNotification: sendPushNotification(sender, logger),
    })

    const command: HandleEmailCommand = {
      input: {
        mailRaw: raw,
      },
      context: {
        now: now.timestamp(),
      },
    }

    try {
      await Result.pipe(
        Result.succeed(command),
        Result.andThen(workflow),
        Result.inspect((event) => {
          logger.info('利用記録を保存しました', {
            transaction: event.transaction,
          })
        }),
        Result.inspectError((error) => {
          logger.error('メールの処理中にエラーが発生しました', error)
        }),
        Result.orElse((error) =>
          match(error)
            .with(
              P.instanceOf(EmailParseError),
              P.instanceOf(EmailSenderNotAllowedError),
              P.instanceOf(TransactionExtractionError),
              () => Result.succeed(undefined),
            )
            .exhaustive(),
        ),
        Result.assertSuccess,
        Result.unwrap(),
      )
    } catch (error: unknown) {
      throw new ActionUnexpectedError(
        'メールの処理中に予期せぬエラーが発生しました',
        { cause: error },
      )
    }
  }

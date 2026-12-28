import type { DeviceId, SubscribedDevice } from '@view-router/domain/device'
import type { ParsedEmail } from '@view-router/domain/email'
import type {
  EmailSenderNotAllowedError,
  TransactionExtractionError,
} from '@view-router/domain/email/errors'
import { createTransactionFromEmail } from '@view-router/domain/email/logic'
import type {
  Transaction,
  TransactionId,
} from '@view-router/domain/transaction'
import type { Timestamp } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import type { MailParser } from 'src/lib/mail-parser'
import type { EmailParseError } from 'src/lib/mail-parser/errors'

// MARK: step types

export type HandleEmailCommand = {
  input: {
    mailRaw: ReadableStream<Uint8Array>
  }
  context: {
    now: Timestamp
  }
}

type MailParsed = {
  input: {
    mail: ParsedEmail
  }
  context: {
    now: Timestamp
  }
}

type TransactionCreated = {
  input: {
    transaction: Transaction
  }
  context: {
    now: Timestamp
  }
}

type NotificationDestinationsResolved = {
  input: {
    transaction: Transaction
    devices: SubscribedDevice[]
  }
  context: {
    now: Timestamp
  }
}

type NotificationsSent = {
  input: {
    transaction: Transaction
    sent: {
      deviceId: DeviceId
      apnsId: string
    }[]
  }
  context: {
    now: Timestamp
  }
}

export type EmailHandledEvent = {
  transaction: Transaction
  sent: {
    deviceId: DeviceId
    apnsId: string
  }[]
}

// MARK: effects

type Effects = {
  parseMail: MailParser
  saveTransaction: (item: Transaction) => Promise<Transaction>
  listAllSubscribedDevice: () => Promise<SubscribedDevice[]>
  sendPushNotification: (props: {
    transactionId: TransactionId
    destinations: SubscribedDevice[]
  }) => Promise<
    {
      deviceId: DeviceId
      apnsId: string
    }[]
  >
}

// MARK: definitions

const parseMail =
  (effects: Effects) =>
  (
    command: HandleEmailCommand,
  ): Result.ResultAsync<MailParsed, EmailParseError> =>
    Result.pipe(
      effects.parseMail(command.input.mailRaw),
      Result.map((mail) => ({
        input: { mail },
        context: command.context,
      })),
    )

const createTransaction = (
  command: MailParsed,
): Result.Result<
  TransactionCreated,
  EmailSenderNotAllowedError | TransactionExtractionError
> =>
  Result.pipe(
    createTransactionFromEmail(command.context.now)(command.input.mail),
    Result.map((transaction) => ({
      input: { transaction },
      context: command.context,
    })),
  )

const persistTransaction =
  (effects: Effects) =>
  async (command: TransactionCreated): Promise<TransactionCreated> => ({
    input: {
      transaction: await effects.saveTransaction(command.input.transaction),
    },
    context: command.context,
  })

const resolveNotificationDestinations =
  (effects: Effects) =>
  async (
    command: TransactionCreated,
  ): Promise<NotificationDestinationsResolved> => ({
    input: {
      transaction: command.input.transaction,
      devices: await effects.listAllSubscribedDevice(),
    },
    context: command.context,
  })

const sendPushNotifications =
  (effects: Effects) =>
  async (
    command: NotificationDestinationsResolved,
  ): Promise<NotificationsSent> => {
    const results = await effects.sendPushNotification({
      transactionId: command.input.transaction.id,
      destinations: command.input.devices,
    })

    return {
      input: {
        transaction: command.input.transaction,
        sent: results,
      },
      context: command.context,
    }
  }

const createEvent = (command: NotificationsSent): EmailHandledEvent =>
  command.input

export const createHandleEmailWorkflow =
  (effects: Effects) =>
  (
    command: HandleEmailCommand,
  ): Result.ResultAsync<
    EmailHandledEvent,
    EmailParseError | EmailSenderNotAllowedError | TransactionExtractionError
  > =>
    Result.pipe(
      Result.succeed(command),
      Result.andThen(parseMail(effects)),
      Result.andThen(createTransaction),
      Result.andThenPromise(persistTransaction(effects)),
      Result.andThenPromise(resolveNotificationDestinations(effects)),
      Result.andThenPromise(sendPushNotifications(effects)),
      Result.map(createEvent),
    )

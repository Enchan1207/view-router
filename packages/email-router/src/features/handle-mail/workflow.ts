import type { ParsedEmail } from '@view-router/domain/email'
import type {
  EmailSenderNotAllowedError,
  TransactionExtractionError,
} from '@view-router/domain/email/errors'
import { createTransactionFromEmail } from '@view-router/domain/email/logic'
import type { Transaction } from '@view-router/domain/transaction'
import type { Timestamp } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import type { MailParser } from 'src/lib/mail-parser'
import type { EmailParseError } from 'src/lib/mail-parser/errors'
import type { NotificationPublisher } from 'src/lib/notification-publisher'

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

export type EmailHandledEvent = {
  transaction: Transaction
}

// MARK: effects

type Effects = {
  parseMail: MailParser
  saveTransaction: (item: Transaction) => Promise<Transaction>
  publishNotification: NotificationPublisher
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

const publishNotification =
  (effects: Effects) =>
  async (command: TransactionCreated): Promise<TransactionCreated> => {
    await effects.publishNotification(command.input.transaction.id)
    return command
  }

const createEvent = (command: TransactionCreated): EmailHandledEvent =>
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
      Result.andThenPromise(publishNotification(effects)),
      Result.map(createEvent),
    )

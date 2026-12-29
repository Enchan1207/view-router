import type { Transaction } from '@view-router/domain/transaction'
import { createTransaction } from '@view-router/domain/transaction/logic'
import type { Timestamp } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import type { NotificationPublisher } from 'src/lib/notification-publisher'

// MARK: step types

export type CreateTransactionCommand = {
  input: {
    merchantName: string
    amount: number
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

export type TransactionCreatedEvent = {
  transaction: Transaction
}

// MARK: effects

type Effects = {
  saveTransaction: (item: Transaction) => Promise<Transaction>
  publishNotification: NotificationPublisher
}

// MARK: definitions

const createTransactionItem = (
  command: CreateTransactionCommand,
): TransactionCreated => {
  const transaction = createTransaction(command.context.now)({
    merchantName: command.input.merchantName,
    amount: command.input.amount,
    usedAt: command.context.now,
  })

  return {
    input: {
      transaction,
    },
    context: command.context,
  }
}

const persistTransaction =
  (effects: Effects) =>
  async (command: TransactionCreated): Promise<TransactionCreated> => {
    const saved = await effects.saveTransaction(command.input.transaction)

    return {
      input: {
        transaction: saved,
      },
      context: command.context,
    }
  }

const publishNotification =
  (effects: Effects) =>
  async (command: TransactionCreated): Promise<TransactionCreated> => {
    await effects.publishNotification(command.input.transaction.id)
    return command
  }

const createEvent = (command: TransactionCreated): TransactionCreatedEvent =>
  command.input

export const createCreateTransactionWorkflow =
  (effects: Effects) =>
  (
    command: CreateTransactionCommand,
  ): Result.ResultAsync<TransactionCreatedEvent, never> =>
    Result.pipe(
      Result.succeed(command),
      Result.map(createTransactionItem),
      Result.andThenPromise(persistTransaction(effects)),
      Result.andThenPromise(publishNotification(effects)),
      Result.map(createEvent),
    )

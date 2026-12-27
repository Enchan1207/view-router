import type {
  Transaction,
  TransactionId,
} from '@view-router/domain/transaction'
import { Result } from '@view-router/foundation/result'

import type { TransactionNotFoundError } from './errors'

// MARK: step types

export type GetTransactionCommand = {
  input: {
    id: TransactionId
  }
  // this workflow has no context
}

type TransactionResolved = {
  input: {
    transaction: Transaction
  }
}

export type TransactionRetrievedEvent = {
  transaction: Transaction
}

// MARK: effects

type Effects = {
  getTransaction: (
    id: TransactionId,
  ) => Result.ResultAsync<Transaction, TransactionNotFoundError>
}

// MARK: definitions

const resolveTransaction =
  (effects: Effects) =>
  (
    command: GetTransactionCommand,
  ): Result.ResultAsync<TransactionResolved, TransactionNotFoundError> =>
    Result.pipe(
      effects.getTransaction(command.input.id),
      Result.map((transaction) => ({ input: { transaction } })),
    )

const createEvent = (
  command: TransactionResolved,
): TransactionRetrievedEvent => ({
  transaction: command.input.transaction,
})

export const createGetTransactionWorkflow =
  (effects: Effects) =>
  (
    command: GetTransactionCommand,
  ): Result.ResultAsync<TransactionRetrievedEvent, TransactionNotFoundError> =>
    Result.pipe(
      Result.succeed(command),
      Result.andThen(resolveTransaction(effects)),
      Result.map(createEvent),
    )

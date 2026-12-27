import type {
  Transaction,
  TransactionId,
} from '@view-router/domain/transaction'

export type GetTransactionCommand = { input: { id: TransactionId } }

export const createGetTransactionWorkflow =
  (effects: {
    find: (id: TransactionId) => Promise<Transaction | undefined>
  }) =>
  (command: GetTransactionCommand): Promise<Transaction | undefined> =>
    effects.find(command.input.id)

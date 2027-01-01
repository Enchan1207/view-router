import type { TransactionId } from '@view-router/domain/transaction'
import type { Timestamp } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'

// MARK: step types

type RecentTransaction = {
  id: TransactionId
  usedAt: Timestamp
  merchantName: string
  amount: number
}

type RecentTransactionsListed = {
  input: {
    items: RecentTransaction[]
  }
}

export type RecentTransactionsListedEvent = {
  items: RecentTransaction[]
}

// MARK: effects

type Effects = {
  listRecentTransactions: (query: {
    limit: number
  }) => Promise<RecentTransaction[]>
}

// MARK: definitions

const listRecentTransactions =
  (effects: Effects) => async (): Promise<RecentTransactionsListed> => ({
    input: {
      items: await effects.listRecentTransactions({ limit: 5 }),
    },
  })

const createEvent = (
  command: RecentTransactionsListed,
): RecentTransactionsListedEvent => ({
  items: command.input.items,
})

export const createListRecentTransactionsWorkflow =
  (effects: Effects) =>
  (): Result.ResultAsync<RecentTransactionsListedEvent, never> =>
    Result.pipe(
      Result.succeed(undefined),
      Result.andThenPromise(listRecentTransactions(effects)),
      Result.map(createEvent),
    )

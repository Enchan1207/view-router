import type {
  Transaction,
  TransactionId,
} from '@view-router/domain/transaction'
import type { Timestamp } from '@view-router/foundation/date'
import { fromIsoDateString } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'

import { ValidationError } from './errors'

// MARK: step types

type TransactionCursor = {
  usedAt: Timestamp
  id: TransactionId
}

export type ListTransactionsCommand = {
  input: {
    from?: string | undefined
    to?: string | undefined
    limit: number
    cursor?: TransactionCursor | undefined
  }
  // this workflow has no context
}

type SearchPeriodResolved = {
  input: {
    from: Timestamp | undefined
    until: Timestamp | undefined
    limit: number
    cursor: TransactionCursor | undefined
  }
}

type TransactionsListed = {
  input: {
    items: Transaction[]
    limit: number
  }
}

export type ListTransactionsEvent = {
  items: Transaction[]
  nextCursor: TransactionCursor | null
}

// MARK: effects

type Effects = {
  list: (query: {
    from: Timestamp | undefined
    until: Timestamp | undefined
    limit: number
    cursor: TransactionCursor | undefined
  }) => Promise<Transaction[]>
}

// MARK: definitions

const resolveSearchPeriod = (
  command: ListTransactionsCommand,
): Result.Result<SearchPeriodResolved, ValidationError> => {
  const { from, to, limit, cursor } = command.input
  const fromDate =
    from === undefined
      ? Result.succeed(undefined)
      : fromIsoDateString(from, 'Asia/Tokyo')
  if (Result.isFailure(fromDate)) {
    return Result.fail(
      new ValidationError('開始日が不正です', { cause: fromDate.error }),
    )
  }

  const toDate =
    to === undefined
      ? Result.succeed(undefined)
      : fromIsoDateString(to, 'Asia/Tokyo')
  if (Result.isFailure(toDate)) {
    return Result.fail(
      new ValidationError('終了日が不正です', { cause: toDate.error }),
    )
  }

  if (
    fromDate.value !== undefined &&
    toDate.value !== undefined &&
    fromDate.value.isAfter(toDate.value)
  ) {
    return Result.fail(new ValidationError('開始日が終了日より後です'))
  }

  return Result.succeed({
    input: {
      from: fromDate.value?.timestamp(),
      until: toDate.value?.add(1, 'day').timestamp(),
      limit,
      cursor,
    },
  })
}

const listTransactions =
  (effects: Effects) =>
  async (command: SearchPeriodResolved): Promise<TransactionsListed> => {
    const { limit } = command.input
    const items = await effects.list({ ...command.input, limit: limit + 1 })

    return {
      input: { items, limit },
    }
  }

const createEvent = (command: TransactionsListed): ListTransactionsEvent => {
  const { items, limit } = command.input
  const page = items.slice(0, limit)
  const last = page.at(-1)

  return {
    items: page,
    nextCursor:
      items.length > limit && last !== undefined
        ? { usedAt: last.usedAt, id: last.id }
        : null,
  }
}

export const createListTransactionsWorkflow =
  (effects: Effects) =>
  (
    command: ListTransactionsCommand,
  ): Result.ResultAsync<ListTransactionsEvent, ValidationError> =>
    Result.pipe(
      Result.succeed(command),
      Result.andThen(resolveSearchPeriod),
      Result.andThenPromise(listTransactions(effects)),
      Result.map(createEvent),
    )

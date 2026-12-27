import type {
  Transaction,
  TransactionId,
} from '@view-router/domain/transaction'
import type { Timestamp } from '@view-router/foundation/date'
import { fromIsoDateString } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'

import { ValidationError } from './errors'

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
}

type Effects = {
  list: (query: {
    from: Timestamp | undefined
    until: Timestamp | undefined
    limit: number
    cursor: TransactionCursor | undefined
  }) => Promise<Transaction[]>
}

export type ListTransactionsEvent = {
  items: Transaction[]
  nextCursor: TransactionCursor | null
}

export const createListTransactionsWorkflow =
  (effects: Effects) =>
  async (
    command: ListTransactionsCommand,
  ): Result.ResultAsync<ListTransactionsEvent, ValidationError> => {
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

    const items = await effects.list({
      from: fromDate.value?.timestamp(),
      until: toDate.value?.add(1, 'day').timestamp(),
      limit: limit + 1,
      cursor,
    })
    const hasMore = items.length > limit
    const page = items.slice(0, limit)
    const last = page.at(-1)
    return Result.succeed({
      items: page,
      nextCursor:
        hasMore && last !== undefined
          ? { usedAt: last.usedAt, id: last.id }
          : null,
    })
  }

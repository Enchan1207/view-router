import type {
  Transaction,
  TransactionCursor,
  TransactionId,
} from '@view-router/domain/transaction'

export type ListTransactionsCommand = {
  input: {
    from?: string | undefined
    to?: string | undefined
    limit: number
    cursor?: TransactionCursor | undefined
  }
}

export type TransactionQuery = {
  from?: Date | undefined
  until?: Date | undefined
  limit: number
  cursor?: TransactionCursor | undefined
}

type Effects = {
  list: (query: TransactionQuery) => Promise<Transaction[]>
  find: (id: TransactionId) => Promise<Transaction | undefined>
}

export const createListTransactionsWorkflow =
  (effects: Pick<Effects, 'list'>) =>
  async (command: ListTransactionsCommand) => {
    const { from, to, limit, cursor } = command.input
    if (from !== undefined && to !== undefined && from > to) {
      return { ok: false as const, reason: 'invalid_range' as const }
    }

    const items = await effects.list({
      from: from === undefined ? undefined : new Date(`${from}T00:00:00+09:00`),
      until:
        to === undefined
          ? undefined
          : new Date(Date.parse(`${to}T00:00:00+09:00`) + 86_400_000),
      limit: limit + 1,
      cursor,
    })
    const hasMore = items.length > limit
    const page = items.slice(0, limit)
    const last = page.at(-1)
    return {
      ok: true as const,
      items: page,
      nextCursor:
        hasMore && last !== undefined
          ? { usedAt: last.usedAt, id: last.id }
          : null,
    }
  }

export type GetTransactionCommand = { input: { id: TransactionId } }

export const createGetTransactionWorkflow =
  (effects: Pick<Effects, 'find'>) =>
  (command: GetTransactionCommand): Promise<Transaction | undefined> =>
    effects.find(command.input.id)

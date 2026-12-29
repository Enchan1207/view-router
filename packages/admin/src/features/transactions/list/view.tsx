import type { Transaction } from '@view-router/domain/transaction'
import { dayjs } from '@view-router/foundation/date'
import type { FC } from 'hono/jsx'

type Props = {
  items: Transaction[]
  from: string | undefined
  to: string | undefined
  limit: number
  cursor: string | undefined
  nextCursor: string | null
}

const currency = new Intl.NumberFormat('ja-JP', {
  style: 'currency',
  currency: 'JPY',
})

const transactionUrl = (props: Props, cursor?: string): string => {
  const query = new URLSearchParams({ limit: String(props.limit) })
  if (props.from !== undefined) {
    query.set('from', props.from)
  }
  if (props.to !== undefined) {
    query.set('to', props.to)
  }
  if (cursor !== undefined) {
    query.set('cursor', cursor)
  }

  return `/transactions?${query.toString()}`
}

const Empty: FC = () => (
  <p class="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
    利用記録がありません。
  </p>
)

const TransactionList: FC<{ items: Transaction[] }> = ({ items }) => (
  <div class="overflow-x-auto rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
    <table class="w-full text-left text-sm">
      <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        <tr>
          <th scope="col" class="whitespace-nowrap px-4 py-3 font-medium">
            利用日時 (JST)
          </th>
          <th scope="col" class="whitespace-nowrap px-4 py-3 font-medium">
            利用加盟店
          </th>
          <th
            scope="col"
            class="whitespace-nowrap px-4 py-3 text-right font-medium"
          >
            利用金額
          </th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-200 dark:divide-slate-800">
        {items.map((transaction) => (
          <tr key={transaction.id}>
            <td class="whitespace-nowrap px-4 py-3 tabular-nums">
              {dayjs(transaction.usedAt)
                .tz('Asia/Tokyo')
                .format('YYYY/MM/DD HH:mm:ss')}
            </td>
            <td class="px-4 py-3">{transaction.merchantName}</td>
            <td class="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
              {currency.format(transaction.amount)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

const TransactionFilterForm: FC<Pick<Props, 'from' | 'to' | 'limit'>> = (
  props,
) => (
  <form
    method="get"
    action="/transactions"
    class="mb-6 flex flex-wrap items-end gap-4"
  >
    <label class="grid gap-1 text-sm font-medium">
      開始日
      <input
        type="date"
        name="from"
        value={props.from ?? ''}
        class="rounded-md border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
      />
    </label>
    <label class="grid gap-1 text-sm font-medium">
      終了日
      <input
        type="date"
        name="to"
        value={props.to ?? ''}
        class="rounded-md border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
      />
    </label>
    <input type="hidden" name="limit" value={String(props.limit)} />
    <button
      type="submit"
      class="cursor-pointer rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-300"
    >
      絞り込む
    </button>
    <a
      href="/transactions"
      class="px-2 py-2 text-sm font-medium text-slate-600 underline underline-offset-4 dark:text-slate-300"
    >
      クリア
    </a>
  </form>
)

export const TransactionListView: FC<Props> = (props) => (
  <>
    <TransactionFilterForm
      from={props.from}
      to={props.to}
      limit={props.limit}
    />
    {props.items.length === 0 ? (
      <Empty />
    ) : (
      <TransactionList items={props.items} />
    )}
    <nav
      class="mt-4 flex items-center gap-4 text-sm font-medium"
      aria-label="ページ移動"
    >
      {props.cursor !== undefined && (
        <a href={transactionUrl(props)} class="underline underline-offset-4">
          最初のページ
        </a>
      )}
      {props.nextCursor !== null && (
        <a
          href={transactionUrl(props, props.nextCursor)}
          rel="next"
          class="underline underline-offset-4"
        >
          次のページ
        </a>
      )}
    </nav>
  </>
)

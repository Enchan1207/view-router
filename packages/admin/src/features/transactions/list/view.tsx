import { ChevronRight, ChevronsLeft, Search } from '@lucide/hono'
import type { Transaction } from '@view-router/domain/transaction'
import type { FC } from 'hono/jsx'
import { formatTimestamp } from 'src/lib/date'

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
  <p class="rounded-box border border-base-300 bg-base-100 p-8 text-center text-base-content/60">
    利用記録がありません。
  </p>
)

const TransactionList: FC<{ items: Transaction[] }> = ({ items }) => (
  <div class="overflow-x-auto rounded-box border border-base-300 bg-base-100">
    <table class="table table-zebra">
      <thead class="bg-base-200">
        <tr>
          <th scope="col" class="whitespace-nowrap font-medium">
            利用日時 (JST)
          </th>
          <th scope="col" class="whitespace-nowrap font-medium">
            利用加盟店
          </th>
          <th scope="col" class="whitespace-nowrap text-right font-medium">
            利用金額
          </th>
        </tr>
      </thead>
      <tbody>
        {items.map((transaction) => (
          <tr key={transaction.id}>
            <td class="whitespace-nowrap tabular-nums">
              {formatTimestamp(transaction.usedAt)}
            </td>
            <td>{transaction.merchantName}</td>
            <td class="whitespace-nowrap text-right font-medium tabular-nums">
              {currency.format(transaction.amount)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

const TransactionFilterForm: FC<{
  from: string | undefined
  to: string | undefined
  limit: number
}> = (props) => (
  <form
    method="get"
    action="/transactions"
    class="mb-6 flex flex-wrap items-end gap-4"
  >
    <label class="grid gap-1 text-sm font-medium">
      開始日
      <input type="date" name="from" value={props.from ?? ''} class="input" />
    </label>
    <label class="grid gap-1 text-sm font-medium">
      終了日
      <input type="date" name="to" value={props.to ?? ''} class="input" />
    </label>
    <input type="hidden" name="limit" value={String(props.limit)} />
    <button type="submit" class="btn btn-primary">
      <Search size={18} />
      絞り込む
    </button>
    {((props.from ?? '') !== '' || (props.to ?? '') !== '') && (
      <a href="/transactions" class="btn btn-outline">
        クリア
      </a>
    )}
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
    <nav class="mt-4 join" aria-label="ページ移動">
      {props.cursor !== undefined && (
        <a href={transactionUrl(props)} class="btn btn-outline join-item">
          <ChevronsLeft size={18} />
          最初のページ
        </a>
      )}
      {props.nextCursor !== null && (
        <a
          href={transactionUrl(props, props.nextCursor)}
          rel="next"
          class="btn btn-outline join-item"
        >
          次のページ
          <ChevronRight size={18} />
        </a>
      )}
    </nav>
  </>
)

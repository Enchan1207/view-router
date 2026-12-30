import { ChevronRight, ChevronsLeft, Plus } from '@lucide/hono'
import type { Transaction } from '@view-router/domain/transaction'
import type { FC } from 'hono/jsx'
import { TransactionFilterForm } from 'src/components/transactions/filter-form'
import { EmptyState } from 'src/components/ui/empty-state'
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

const CreateTransactionDialog: FC = () => (
  <>
    <button
      type="button"
      class="btn btn-primary justify-self-start md:mt-6 md:justify-self-end"
      commandfor="create-transaction-dialog"
      command="show-modal"
    >
      <Plus size={18} />
      項目を追加
    </button>
    <dialog
      id="create-transaction-dialog"
      class="modal"
      aria-labelledby="create-transaction-title"
      aria-describedby="create-transaction-description"
    >
      <div class="modal-box">
        <h2 id="create-transaction-title" class="text-lg font-semibold">
          項目を追加
        </h2>
        <p
          id="create-transaction-description"
          class="mt-2 text-sm text-base-content/70"
        >
          履歴を保存し、登録済みデバイスへ通知します。
        </p>
        <form method="post" action="/transactions/create" class="mt-6">
          <div class="grid gap-4">
            <label class="grid gap-1 text-sm font-medium">
              加盟店名
              <input
                type="text"
                name="merchantName"
                value="ダミー店舗"
                required
                class="input w-full"
              />
            </label>
            <label class="grid gap-1 text-sm font-medium">
              金額（円）
              <input
                type="number"
                name="amount"
                min="0"
                max={Number.MAX_SAFE_INTEGER}
                step="1"
                inputmode="numeric"
                required
                autofocus
                class="input w-full"
              />
            </label>
          </div>
          <div class="modal-action flex-wrap">
            <button
              type="button"
              commandfor="create-transaction-dialog"
              command="close"
              class="btn btn-outline"
            >
              キャンセル
            </button>
            <button type="submit" class="btn btn-primary">
              追加して通知
            </button>
          </div>
        </form>
      </div>
    </dialog>
  </>
)

export const TransactionListView: FC<Props> = (props) => (
  <>
    <div class="mb-6 grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_auto]">
      <div id="transaction-filter">
        <TransactionFilterForm
          from={props.from ?? ''}
          to={props.to ?? ''}
          limit={String(props.limit)}
          hasAppliedFilter={props.from !== undefined || props.to !== undefined}
          invalid={false}
        />
      </div>
      <CreateTransactionDialog />
    </div>
    {props.items.length === 0 ? (
      <EmptyState />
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

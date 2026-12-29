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

export const TransactionListView: FC<Props> = (props) => (
  <>
    <form method="get" action="/transactions">
      <label>
        開始日
        <input type="date" name="from" value={props.from ?? ''} />
      </label>
      <label>
        終了日
        <input type="date" name="to" value={props.to ?? ''} />
      </label>
      <input type="hidden" name="limit" value={String(props.limit)} />
      <button type="submit">絞り込む</button>
      <a href="/transactions">クリア</a>
    </form>
    {props.items.length === 0 ? (
      <p>利用記録がありません。</p>
    ) : (
      <div class="table-container">
        <table>
          <thead>
            <tr>
              <th scope="col">利用日時 (JST)</th>
              <th scope="col">利用加盟店</th>
              <th scope="col" class="amount">
                利用金額
              </th>
            </tr>
          </thead>
          <tbody>
            {props.items.map((transaction) => (
              <tr key={transaction.id}>
                <td class="date">
                  {dayjs(transaction.usedAt)
                    .tz('Asia/Tokyo')
                    .format('YYYY/MM/DD HH:mm:ss')}
                </td>
                <td>{transaction.merchantName}</td>
                <td class="amount">{currency.format(transaction.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
    <nav class="pagination" aria-label="ページ移動">
      {props.cursor !== undefined && (
        <a href={transactionUrl(props)}>最初のページ</a>
      )}
      {props.nextCursor !== null && (
        <a href={transactionUrl(props, props.nextCursor)} rel="next">
          次のページ
        </a>
      )}
    </nav>
  </>
)

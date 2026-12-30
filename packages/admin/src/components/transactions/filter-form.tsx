import { Search } from '@lucide/hono'
import type { Event, FC, InputEvent } from 'hono/jsx'

type Props = {
  from: string
  to: string
  limit: string
  hasAppliedFilter: boolean
  invalid: boolean
  onFromInput?: (event: InputEvent) => void
  onToInput?: (event: InputEvent) => void
  onSubmit?: (event: Event) => void
}

export const TransactionFilterForm: FC<Props> = (props) => {
  const { invalid } = props

  return (
    <form
      method="get"
      action="/transactions"
      class="grid gap-4"
      {...(props.onSubmit === undefined ? {} : { onSubmit: props.onSubmit })}
    >
      <div class="flex flex-wrap items-end gap-4">
        <label class="grid gap-1 text-sm font-medium">
          開始日
          <input
            type="date"
            name="from"
            value={props.from}
            class="input"
            {...(props.onFromInput === undefined
              ? {}
              : { onInput: props.onFromInput })}
          />
        </label>
        <label class="grid gap-1 text-sm font-medium">
          終了日
          <input
            type="date"
            name="to"
            value={props.to}
            class={invalid ? 'input input-error' : 'input'}
            aria-invalid={invalid ? 'true' : undefined}
            aria-describedby={
              invalid ? 'transaction-filter-date-error' : undefined
            }
            {...(props.onToInput === undefined
              ? {}
              : { onInput: props.onToInput })}
          />
        </label>
        <input type="hidden" name="limit" value={props.limit} />
        <button type="submit" class="btn btn-primary" disabled={invalid}>
          <Search size={18} />
          絞り込む
        </button>
        {props.hasAppliedFilter && (
          <a href="/transactions" class="btn btn-outline">
            クリア
          </a>
        )}
      </div>
      {invalid && (
        <p
          id="transaction-filter-date-error"
          role="alert"
          class="text-sm text-error"
        >
          開始日は終了日以前の日付を指定してください。
        </p>
      )}
    </form>
  )
}

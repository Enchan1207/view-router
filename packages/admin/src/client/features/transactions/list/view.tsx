import type { FC } from 'hono/jsx/dom'
import { useState } from 'hono/jsx/dom'
import { TransactionFilterForm } from 'src/components/transactions/filter-form'

type Props = {
  from: string
  to: string
  limit: string
  hasAppliedFilter: boolean
}

export const TransactionFilter: FC<Props> = (props) => {
  const [from, setFrom] = useState(props.from)
  const [to, setTo] = useState(props.to)
  const invalid = from !== '' && to !== '' && from > to

  return (
    <TransactionFilterForm
      from={from}
      to={to}
      limit={props.limit}
      hasAppliedFilter={props.hasAppliedFilter}
      invalid={invalid}
      onFromInput={(event) => {
        if (event.currentTarget instanceof HTMLInputElement) {
          setFrom(event.currentTarget.value)
        }
      }}
      onToInput={(event) => {
        if (event.currentTarget instanceof HTMLInputElement) {
          setTo(event.currentTarget.value)
        }
      }}
      onSubmit={(event) => {
        if (invalid) {
          event.preventDefault()
        }
      }}
    />
  )
}

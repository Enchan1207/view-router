import { mount } from 'src/client/mount'

import { TransactionFilter } from './view'

export const mountTransactionFilter = () => {
  const selector = '#transaction-filter'
  const root = document.querySelector(selector)
  if (root === null) {
    return
  }

  const from = root.querySelector('input[name="from"]')
  const to = root.querySelector('input[name="to"]')
  const limit = root.querySelector('input[name="limit"]')
  if (
    !(from instanceof HTMLInputElement) ||
    !(to instanceof HTMLInputElement) ||
    !(limit instanceof HTMLInputElement)
  ) {
    return
  }

  mount(
    selector,
    <TransactionFilter
      from={from.value}
      to={to.value}
      limit={limit.value}
      hasAppliedFilter={from.defaultValue !== '' || to.defaultValue !== ''}
    />,
  )
}

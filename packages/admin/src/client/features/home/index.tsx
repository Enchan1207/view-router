import type { InferResponseType } from 'hono/client'
import type { FC } from 'hono/jsx/dom'
import { api } from 'src/client/api'
import { mount } from 'src/client/mount'
import { formatTimestamp } from 'src/lib/date'

import { CardResource } from './resource'

type Registrations = InferResponseType<typeof api.home.registrations.$get, 200>
type Devices = InferResponseType<typeof api.home.devices.$get, 200>
type Transactions = InferResponseType<typeof api.home.transactions.$get, 200>

const loadRegistrations = async (signal: AbortSignal) => {
  const response = await api.home.registrations.$get({}, { init: { signal } })
  return response.ok ? response.json() : null
}

const loadDevices = async (signal: AbortSignal) => {
  const response = await api.home.devices.$get({}, { init: { signal } })
  return response.ok ? response.json() : null
}

const loadTransactions = async (signal: AbortSignal) => {
  const response = await api.home.transactions.$get({}, { init: { signal } })
  return response.ok ? response.json() : null
}

const RegistrationSummary: FC<{ data: Registrations }> = ({ data }) => (
  <div>
    <p class="text-sm text-base-content/70">有効期限内の承認待ち</p>
    <p class="mt-2 text-4xl font-semibold tabular-nums">
      {data.pending.toLocaleString('ja-JP')}
      <span class="ml-2 text-sm font-normal">件</span>
    </p>
    <p class="mt-4 text-sm text-base-content/70">
      {data.pending === 0
        ? '承認待ちのリクエストはありません。'
        : 'デバイス管理画面で登録コードを確認し、承認してください。'}
    </p>
  </div>
)

const DeviceSummary: FC<{ data: Devices }> = ({ data }) => (
  <dl class="space-y-4">
    <div>
      <dt class="text-sm text-base-content/70">登録デバイス</dt>
      <dd class="mt-2 text-4xl font-semibold tabular-nums">
        {data.total.toLocaleString('ja-JP')}
        <span class="ml-2 text-sm font-normal">台</span>
      </dd>
    </div>
    <div class="flex flex-wrap items-baseline justify-between gap-2 border-t border-base-300 pt-4">
      <dt class="text-sm">APNs 未登録</dt>
      <dd>
        <a
          href="/devices?subscribed=false"
          class="link link-primary link-hover tabular-nums"
        >
          {data.unsubscribed.toLocaleString('ja-JP')} 台
        </a>
      </dd>
    </div>
  </dl>
)

const currency = new Intl.NumberFormat('ja-JP', {
  style: 'currency',
  currency: 'JPY',
})

const RecentTransactions: FC<{ data: Transactions }> = ({ data }) =>
  data.items.length === 0 ? (
    <p class="text-sm text-base-content/70">取引履歴はありません。</p>
  ) : (
    <ul class="divide-y divide-base-300">
      {data.items.map((item) => (
        <li key={item.id} class="py-3 first:pt-0 last:pb-0">
          <p class="text-xs tabular-nums text-base-content/70">
            {formatTimestamp(item.used_at)} (JST)
          </p>
          <div class="mt-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <p class="min-w-0 break-all text-sm">{item.merchant_name}</p>
            <p class="ml-auto whitespace-nowrap font-medium tabular-nums">
              {currency.format(item.amount)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  )

export const mountHomeCards = () => {
  mount(
    '#home-registrations',
    <CardResource
      title="登録リクエスト"
      load={loadRegistrations}
      renderContent={(data) => <RegistrationSummary data={data} />}
    />,
  )
  mount(
    '#home-devices',
    <CardResource
      title="デバイスの状況"
      load={loadDevices}
      renderContent={(data) => <DeviceSummary data={data} />}
    />,
  )
  mount(
    '#home-transactions',
    <CardResource
      title="最近の取引"
      load={loadTransactions}
      renderContent={(data) => <RecentTransactions data={data} />}
    />,
  )
}

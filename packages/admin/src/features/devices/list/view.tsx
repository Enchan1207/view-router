import { Check, Trash2 } from '@lucide/hono'
import type { DeviceId } from '@view-router/domain/device'
import type {
  DeviceRegistrationCode,
  DeviceRegistrationId,
} from '@view-router/domain/device-registration'
import type { Timestamp } from '@view-router/foundation/date'
import { dayjs } from '@view-router/foundation/date'
import type { FC } from 'hono/jsx'
import { EmptyState } from 'src/components/ui/empty-state'
import { formatExpiration, formatTimestamp } from 'src/lib/date'
import { match } from 'ts-pattern'

type Registration = {
  id: DeviceRegistrationId
  code: DeviceRegistrationCode
  state: 'pending' | 'approved' | 'consumed'
  createdAt: Timestamp
  expiresAt: Timestamp
}

type RegistrationViewModel = Registration & {
  expired: boolean
  expiresAtLabel: string
}

type Device = {
  id: DeviceId
  subscribed: boolean
  createdAt: Timestamp
  updatedAt: Timestamp
}

const RegistrationStatus: FC<{ registration: RegistrationViewModel }> = ({
  registration,
}) =>
  match(registration)
    .with({ state: 'consumed' }, () => (
      <span class="badge badge-ghost whitespace-nowrap">消費済み</span>
    ))
    .with({ expired: true }, () => (
      <span class="badge badge-error whitespace-nowrap">期限切れ</span>
    ))
    .with({ state: 'approved' }, () => (
      <span class="badge badge-success whitespace-nowrap">承認済み</span>
    ))
    .otherwise(() => (
      <span class="badge badge-warning whitespace-nowrap">承認待ち</span>
    ))

const CleanupButton: FC = () => (
  <form method="post" action="/devices/registrations/cleanup">
    <button type="submit" class="btn btn-error btn-outline">
      <Trash2 size={18} />
      期限切れのリクエストを削除
    </button>
  </form>
)

const ApproveButton: FC<{ registration: RegistrationViewModel }> = ({
  registration,
}) => {
  const dialogId = `approve-${registration.id}`
  const titleId = `${dialogId}-title`
  const descriptionId = `${dialogId}-description`

  return (
    <>
      <button
        type="button"
        class="btn btn-primary"
        commandfor={dialogId}
        command="show-modal"
      >
        <Check size={18} />
        承認する
      </button>
      <dialog
        id={dialogId}
        class="modal"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
      >
        <div class="modal-box">
          <h3 id={titleId} class="text-lg font-semibold">
            登録リクエストを承認しますか？
          </h3>
          <p class="my-6 text-center font-mono text-3xl font-semibold tracking-widest">
            {registration.code}
          </p>
          <p
            id={descriptionId}
            class="text-sm leading-relaxed text-base-content/70"
          >
            端末に表示された登録コードと一致するリクエストを承認してください。
          </p>
          <div class="modal-action flex-wrap">
            <form method="dialog">
              <button type="submit" class="btn btn-outline" autofocus>
                キャンセル
              </button>
            </form>
            <form method="post" action="/devices/registrations/approve">
              <input type="hidden" name="id" value={registration.id} />
              <button type="submit" class="btn btn-primary">
                <Check size={18} />
                承認する
              </button>
            </form>
          </div>
        </div>
      </dialog>
    </>
  )
}

const RegistrationListItem: FC<{ registration: RegistrationViewModel }> = ({
  registration,
}) => (
  <tr>
    <td class="whitespace-nowrap font-mono font-medium">{registration.code}</td>
    <td
      class={`whitespace-nowrap tabular-nums${registration.expired ? ' font-medium text-error' : ''}`}
    >
      <time
        dateTime={dayjs(registration.expiresAt).toISOString()}
        title={`${formatTimestamp(registration.expiresAt)} (JST)`}
      >
        {registration.expiresAtLabel}
      </time>
    </td>
    <td>
      <RegistrationStatus registration={registration} />
    </td>
    <td>
      <div class="flex min-h-[calc(var(--size-field,0.25rem)*10)] items-center">
        {registration.state === 'pending' && !registration.expired && (
          <ApproveButton registration={registration} />
        )}
      </div>
    </td>
  </tr>
)

const RegistrationList: FC<{ items: RegistrationViewModel[] }> = ({
  items,
}) => (
  <div class="overflow-x-auto rounded-box border border-base-300 bg-base-100">
    <table class="table table-zebra min-w-max">
      <thead class="bg-base-200">
        <tr>
          <th scope="col">登録コード</th>
          <th scope="col">有効期限</th>
          <th scope="col">状態</th>
          <th scope="col">操作</th>
        </tr>
      </thead>
      <tbody>
        {items.map((registration) => (
          <RegistrationListItem
            key={registration.id}
            registration={registration}
          />
        ))}
      </tbody>
    </table>
  </div>
)

const RegistrationSection: FC<{ registrations: RegistrationViewModel[] }> = ({
  registrations,
}) => (
  <section class="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto] sm:items-center">
    <h2 class="text-xl font-semibold">登録リクエスト</h2>
    <div class="min-w-0 sm:col-span-2 sm:row-start-2">
      {registrations.length === 0 ? (
        <EmptyState />
      ) : (
        <RegistrationList items={registrations} />
      )}
    </div>
    {registrations.some((registration) => registration.expired) && (
      <div class="justify-self-end sm:col-start-2 sm:row-start-1">
        <CleanupButton />
      </div>
    )}
  </section>
)

const RevokeButton: FC<{ device: Device }> = ({ device }) => {
  const dialogId = `revoke-${device.id}`
  const titleId = `${dialogId}-title`

  return (
    <>
      <button
        type="button"
        class="btn btn-error btn-outline"
        commandfor={dialogId}
        command="show-modal"
      >
        <Trash2 size={18} />
        解除
      </button>
      <dialog id={dialogId} class="modal" aria-labelledby={titleId}>
        <div class="modal-box">
          <h3 id={titleId} class="text-lg font-semibold">
            デバイス登録を解除しますか？
          </h3>
          <p class="mt-4 break-all font-mono text-sm">{device.id}</p>
          <p class="mt-2 text-sm">
            このデバイスは再登録するまで認証と通知を利用できなくなります。
          </p>
          <div class="modal-action flex-wrap">
            <form method="dialog">
              <button type="submit" class="btn btn-outline" autofocus>
                キャンセル
              </button>
            </form>
            <form method="post" action={`/devices/${device.id}/revoke`}>
              <button type="submit" class="btn btn-error">
                解除する
              </button>
            </form>
          </div>
        </div>
      </dialog>
    </>
  )
}

const DeviceListItem: FC<{ device: Device }> = ({ device }) => (
  <tr>
    <td class="whitespace-nowrap font-mono text-xs">{device.id}</td>
    <td>
      {device.subscribed ? (
        <span class="badge badge-success whitespace-nowrap">登録済み</span>
      ) : (
        <span class="badge badge-ghost whitespace-nowrap">未登録</span>
      )}
    </td>
    <td class="whitespace-nowrap tabular-nums">
      {formatTimestamp(device.createdAt)}
    </td>
    <td class="whitespace-nowrap tabular-nums">
      {formatTimestamp(device.updatedAt)}
    </td>
    <td>
      <RevokeButton device={device} />
    </td>
  </tr>
)

const DeviceList: FC<{ items: Device[] }> = ({ items }) => (
  <div class="overflow-x-auto rounded-box border border-base-300 bg-base-100">
    <table class="table table-zebra min-w-max">
      <thead class="bg-base-200">
        <tr>
          <th scope="col">ID</th>
          <th scope="col">APNs</th>
          <th scope="col">登録日時 (JST)</th>
          <th scope="col">更新日時 (JST)</th>
          <th scope="col">操作</th>
        </tr>
      </thead>
      <tbody>
        {items.map((device) => (
          <DeviceListItem key={device.id} device={device} />
        ))}
      </tbody>
    </table>
  </div>
)

const DeviceSection: FC<{ devices: Device[] }> = ({ devices }) => (
  <section class="space-y-4">
    <h2 class="text-xl font-semibold">登録されているデバイス</h2>
    {devices.length === 0 ? <EmptyState /> : <DeviceList items={devices} />}
  </section>
)

export const DeviceListView: FC<{
  devices: Device[]
  registrations: Registration[]
  now: Timestamp
}> = ({ now, devices, registrations }) => (
  <div class="space-y-8">
    <DeviceSection devices={devices} />
    <RegistrationSection
      registrations={registrations.map((registration) => ({
        ...registration,
        expired: registration.expiresAt <= now,
        expiresAtLabel: formatExpiration(registration.expiresAt, now),
      }))}
    />
  </div>
)

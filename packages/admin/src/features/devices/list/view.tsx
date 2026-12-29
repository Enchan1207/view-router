import { Check, Trash2 } from '@lucide/hono'
import type { Timestamp } from '@view-router/foundation/date'
import { dayjs } from '@view-router/foundation/date'
import type { FC } from 'hono/jsx'

import type { ListDevicesEvent } from './workflow'

type Registration = ListDevicesEvent['registrations'][number]
type Device = ListDevicesEvent['devices'][number]

const formatTimestamp = (timestamp: Timestamp) =>
  dayjs(timestamp).tz('Asia/Tokyo').format('YYYY/MM/DD HH:mm:ss')

const RegistrationStatus: FC<{ registration: Registration }> = ({
  registration,
}) => {
  if (registration.state === 'consumed') {
    return <span class="badge badge-ghost">消費済み</span>
  }
  if (registration.expired) {
    return <span class="badge badge-ghost">期限切れ</span>
  }
  if (registration.state === 'approved') {
    return <span class="badge badge-success">承認済み</span>
  }
  return <span class="badge badge-warning">承認待ち</span>
}

const RegistrationList: FC<Pick<ListDevicesEvent, 'registrations'>> = ({
  registrations,
}) => (
  <section class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 class="text-xl font-semibold">登録リクエスト</h2>
      <form method="post" action="/devices/registrations/cleanup">
        <button
          type="submit"
          class="btn btn-outline btn-sm"
          disabled={!registrations.some((registration) => registration.expired)}
        >
          <Trash2 size={16} />
          期限切れを削除
        </button>
      </form>
    </div>
    <p class="text-sm text-base-content/70">
      端末に表示された登録コードと一致するリクエストを承認してください。
    </p>
    <div class="overflow-x-auto rounded-box border border-base-300 bg-base-100">
      <table class="table table-zebra">
        <thead class="bg-base-200">
          <tr>
            <th scope="col">登録コード</th>
            <th scope="col">作成日時 (JST)</th>
            <th scope="col">有効期限 (JST)</th>
            <th scope="col">状態</th>
            <th scope="col">操作</th>
          </tr>
        </thead>
        <tbody>
          {registrations.length === 0 && (
            <tr>
              <td colSpan={5} class="p-8 text-center text-base-content/60">
                登録リクエストがありません。
              </td>
            </tr>
          )}
          {registrations.map((registration) => (
            <tr key={registration.id}>
              <td class="font-mono font-medium">{registration.code}</td>
              <td class="whitespace-nowrap tabular-nums">
                {formatTimestamp(registration.createdAt)}
              </td>
              <td class="whitespace-nowrap tabular-nums">
                {formatTimestamp(registration.expiresAt)}
              </td>
              <td>
                <RegistrationStatus registration={registration} />
              </td>
              <td>
                {registration.state === 'pending' && !registration.expired && (
                  <form method="post" action="/devices/registrations/approve">
                    <input type="hidden" name="id" value={registration.id} />
                    <button type="submit" class="btn btn-primary btn-sm">
                      <Check size={16} />
                      承認する
                    </button>
                  </form>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </section>
)

const RevokeButton: FC<{ device: Device }> = ({ device }) => {
  const dialogId = `revoke-${device.id}`
  const titleId = `${dialogId}-title`

  return (
    <>
      <button
        type="button"
        class="btn btn-error btn-outline btn-sm"
        commandfor={dialogId}
        command="show-modal"
      >
        <Trash2 size={16} />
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
          <div class="modal-action">
            <form method="dialog">
              <button type="submit" class="btn">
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

const DeviceList: FC<Pick<ListDevicesEvent, 'devices'>> = ({ devices }) => (
  <section class="space-y-4">
    <h2 class="text-xl font-semibold">登録済みデバイス</h2>
    <div class="overflow-x-auto rounded-box border border-base-300 bg-base-100">
      <table class="table table-zebra">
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
          {devices.length === 0 && (
            <tr>
              <td colSpan={5} class="p-8 text-center text-base-content/60">
                登録済みのデバイスがありません。
              </td>
            </tr>
          )}
          {devices.map((device) => (
            <tr key={device.id}>
              <td class="font-mono text-xs">{device.id}</td>
              <td>
                {device.subscribed ? (
                  <span class="badge badge-success">登録済み</span>
                ) : (
                  <span class="badge badge-ghost">未登録</span>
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
          ))}
        </tbody>
      </table>
    </div>
  </section>
)

export const DeviceListView: FC<ListDevicesEvent> = ({
  devices,
  registrations,
}) => (
  <div class="space-y-8">
    <RegistrationList registrations={registrations} />
    <DeviceList devices={devices} />
  </div>
)

import { Trash2 } from '@lucide/hono'
import type { DeviceId } from '@view-router/domain/device'
import type { Timestamp } from '@view-router/foundation/date'
import type { FC } from 'hono/jsx'
import { EmptyState } from 'src/components/ui/empty-state'
import { formatTimestamp } from 'src/lib/date'

type Device = {
  id: DeviceId
  subscribed: boolean
  createdAt: Timestamp
  updatedAt: Timestamp
}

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

const DeviceSection: FC<{
  devices: Device[]
  subscribed: boolean | undefined
}> = ({ devices, subscribed }) => (
  <section class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <h2 class="text-xl font-semibold">登録されているデバイス</h2>
      <form
        method="get"
        action="/devices"
        class="flex flex-wrap items-center gap-2"
      >
        <label class="label text-base-content">
          <input
            type="checkbox"
            name="subscribed"
            value="false"
            checked={subscribed === false}
            class="checkbox"
          />
          APNs 未登録のみ表示
        </label>
        <button type="submit" class="btn btn-outline">
          絞り込む
        </button>
      </form>
    </div>
    {devices.length === 0 ? <EmptyState /> : <DeviceList items={devices} />}
  </section>
)

export const DeviceListView: FC<{
  devices: Device[]
  subscribed: boolean | undefined
}> = ({ devices, subscribed }) => (
  <div class="space-y-8">
    <DeviceSection devices={devices} subscribed={subscribed} />
    <div id="registration-list">
      <section class="space-y-4" aria-busy="true">
        <h2 class="text-xl font-semibold">登録リクエスト</h2>
        <p
          role="status"
          class="rounded-box border border-base-300 bg-base-100 p-8 text-center"
        >
          登録リクエストを取得しています…
        </p>
      </section>
    </div>
  </div>
)

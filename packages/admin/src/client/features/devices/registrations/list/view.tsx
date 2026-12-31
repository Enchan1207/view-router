import { Check, RefreshCw, Trash2 } from '@lucide/hono'
import type { Timestamp } from '@view-router/foundation/date'
import { dayjs } from '@view-router/foundation/date'
import type { FC } from 'hono/jsx/dom'
import { useCallback, useEffect, useRef, useState } from 'hono/jsx/dom'
import { api } from 'src/client/api'
import { EmptyState } from 'src/components/ui/empty-state'
import { Message } from 'src/components/ui/message'
import { formatExpiration, formatTimestamp } from 'src/lib/date'
import { match } from 'ts-pattern'

type RegistrationViewModel = {
  id: string
  code: string
  state: 'pending' | 'approved' | 'consumed' | 'expired'
  expiresAt: Timestamp
  expired: boolean
  expiresAtLabel: string
}

const RegistrationStatus: FC<{ registration: RegistrationViewModel }> = ({
  registration,
}) =>
  match(registration)
    .with({ state: 'consumed' }, () => (
      <span class="badge badge-ghost whitespace-nowrap">消費済み</span>
    ))
    .with({ state: 'expired' }, () => (
      <span class="badge badge-error whitespace-nowrap">期限切れ</span>
    ))
    .with({ state: 'approved' }, () => (
      <span class="badge badge-success whitespace-nowrap">承認済み</span>
    ))
    .with({ state: 'pending' }, () => (
      <span class="badge badge-warning whitespace-nowrap">承認待ち</span>
    ))
    .exhaustive()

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
        {registration.state === 'pending' && (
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

export const RegistrationSection: FC = () => {
  const [registrations, setRegistrations] = useState<
    RegistrationViewModel[] | null
  >(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [pendingOnly, setPendingOnly] = useState(false)
  const appliedPendingOnly = useRef(false)
  const inFlight = useRef(false)

  const reload = useCallback((filter: boolean) => {
    if (inFlight.current) {
      return
    }
    inFlight.current = true
    setLoading(true)
    setFailed(false)
    setPendingOnly(filter)

    const load = async () => {
      const response = await api.devices.registrations.$get({
        query: { pending_only: filter ? 'true' : 'false' },
      })
      if (response.status !== 200) {
        setFailed(true)
        setPendingOnly(appliedPendingOnly.current)
        return
      }

      const data = await response.json()
      const now = data.now
      setRegistrations(
        data.items.map((registration): RegistrationViewModel => {
          const expiresAt = registration.expires_at
          return {
            id: registration.id,
            code: registration.code,
            state: registration.state,
            expiresAt,
            expired: registration.expired,
            expiresAtLabel: formatExpiration(expiresAt, now),
          }
        }),
      )
      appliedPendingOnly.current = filter
    }

    load()
      .finally(() => {
        inFlight.current = false
        setLoading(false)
      })
      .catch(() => {
        setFailed(true)
        setPendingOnly(appliedPendingOnly.current)
      })
  }, [])

  useEffect(() => {
    reload(false)
  }, [reload])

  return (
    <section class="space-y-4" aria-busy={loading}>
      <div class="flex flex-wrap items-center justify-between gap-4">
        <h2 class="text-xl font-semibold">登録リクエスト</h2>
        <div class="flex flex-wrap items-center justify-end gap-2">
          <label class="label text-base-content">
            <input
              type="checkbox"
              class="checkbox"
              checked={pendingOnly}
              disabled={loading}
              onChange={(event) => {
                if (event.currentTarget instanceof HTMLInputElement) {
                  reload(event.currentTarget.checked)
                }
              }}
            />
            承認待ちのみ表示
          </label>
          <button
            type="button"
            class="btn btn-outline"
            disabled={loading}
            onClick={() => {
              reload(pendingOnly)
            }}
          >
            {loading ? (
              <span class="loading loading-spinner loading-sm" />
            ) : (
              <RefreshCw size={18} />
            )}
            再読み込み
          </button>
          {registrations?.some((registration) => registration.expired) ===
            true && <CleanupButton />}
        </div>
      </div>
      {failed && <Message message="登録リクエスト一覧を取得できませんでした" />}
      {registrations === null && loading && (
        <p
          role="status"
          class="rounded-box border border-base-300 bg-base-100 p-8 text-center"
        >
          登録リクエストを取得しています…
        </p>
      )}
      {registrations !== null &&
        (registrations.length === 0 ? (
          <EmptyState />
        ) : (
          <RegistrationList items={registrations} />
        ))}
    </section>
  )
}

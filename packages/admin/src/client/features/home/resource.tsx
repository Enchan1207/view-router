import { RefreshCw } from '@lucide/hono'
import type { Child } from 'hono/jsx/dom'
import { useEffect, useState } from 'hono/jsx/dom'
import { CardLoading } from 'src/components/home/card'

type ResourceState<Data> = {
  data: Data | null
  loading: boolean
  failed: boolean
}

export const CardResource = <Data,>({
  title,
  load,
  renderContent,
}: {
  title: string
  load: (signal: AbortSignal) => Promise<Data | null>
  renderContent: (data: Data) => Child
}) => {
  const [state, setState] = useState<ResourceState<Data>>({
    data: null,
    loading: true,
    failed: false,
  })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setState((previous) => ({ ...previous, loading: true, failed: false }))

    load(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setState((previous) => ({
            data: data ?? previous.data,
            loading: false,
            failed: data === null,
          }))
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setState((previous) => ({
            ...previous,
            loading: false,
            failed: true,
          }))
        }
      })
    return () => {
      controller.abort()
    }
  }, [load, attempt])

  return (
    <div class="flex flex-1 flex-col gap-4" aria-busy={state.loading}>
      {state.failed && (
        <p role="alert" class="text-sm text-error">
          取得できませんでした。再読み込みしてください。
          {state.data !== null && '前回取得した内容を表示しています。'}
        </p>
      )}
      {state.data === null
        ? state.loading && <CardLoading />
        : renderContent(state.data)}
      <div class="mt-auto pt-2">
        <button
          type="button"
          class="btn btn-ghost btn-sm"
          disabled={state.loading}
          aria-label={`${title}を再読み込み`}
          onClick={() => {
            setAttempt((previous) => previous + 1)
          }}
        >
          <RefreshCw size={16} />
          {state.loading ? '読み込み中…' : '再読み込み'}
        </button>
      </div>
    </div>
  )
}

import type { FC, PropsWithChildren } from 'hono/jsx'
import { Header } from 'src/components/layout/header'
import { Sidebar } from 'src/components/layout/sidebar'

export const PageLayout: FC<
  PropsWithChildren<{ title: string; path: string }>
> = ({ title, path, children }) => (
  <div class="group flex h-dvh flex-col">
    <Header />
    <div class="drawer min-h-0 flex-1 lg:drawer-open">
      <input
        id="admin-drawer"
        type="checkbox"
        class="drawer-toggle"
        aria-label="ナビゲーションを開閉"
      />
      <div class="drawer-side z-20 lg:h-full lg:min-h-0">
        <label
          htmlFor="admin-drawer"
          aria-label="ナビゲーションを閉じる"
          class="drawer-overlay"
        />
        <Sidebar path={path} />
      </div>
      <div class="drawer-content min-h-0 min-w-0 overflow-y-auto">
        <main class="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8">
          <h1 class="mb-6 text-2xl font-semibold tracking-tight">{title}</h1>
          {children}
        </main>
      </div>
    </div>
  </div>
)

import type { FC } from 'hono/jsx'
import { LogoutButton } from 'src/components/layout/logout-button'

export const Header: FC = () => (
  <header class="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
    <div class="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-4 sm:px-8">
      <span class="text-lg font-semibold tracking-tight">
        VIEW-router Admin
      </span>
      <nav aria-label="メインナビゲーション">
        <a
          href="/transactions"
          class="text-sm font-medium text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
        >
          取引履歴
        </a>
      </nav>
      <div class="ml-auto">
        <LogoutButton />
      </div>
    </div>
  </header>
)

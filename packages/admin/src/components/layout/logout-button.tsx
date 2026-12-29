import type { FC } from 'hono/jsx'

export const LogoutButton: FC = () => (
  <a
    href="/cdn-cgi/access/logout"
    class="rounded-md border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
  >
    ログアウト
  </a>
)

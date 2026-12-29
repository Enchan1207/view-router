import { Receipt } from '@lucide/hono'
import type { FC } from 'hono/jsx'
import { LogoutButton } from 'src/components/layout/logout-button'

export const Sidebar: FC<{ path: string }> = ({ path }) => {
  const active = path === '/transactions' || path.startsWith('/transactions/')

  return (
    <aside class="flex min-h-full w-60 flex-col border-r border-base-300 bg-base-100 p-4">
      <nav aria-label="メインナビゲーション">
        <ul class="menu w-full p-0">
          <li>
            <a
              href="/transactions"
              class={active ? 'menu-active' : undefined}
              aria-current={active ? 'page' : undefined}
            >
              <Receipt size={18} />
              取引履歴
            </a>
          </li>
        </ul>
      </nav>
      <div class="mt-auto border-t border-base-300 pt-4">
        <LogoutButton />
      </div>
    </aside>
  )
}

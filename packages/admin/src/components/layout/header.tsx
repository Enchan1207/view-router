import { Receipt } from '@lucide/hono'
import type { FC } from 'hono/jsx'
import { LogoutButton } from 'src/components/layout/logout-button'

export const Header: FC = () => (
  <header class="border-b border-base-300 bg-base-100">
    <div class="navbar mx-auto max-w-7xl flex-wrap gap-x-4 gap-y-2 px-4 sm:px-8">
      <span class="text-lg font-semibold tracking-tight">
        VIEW-router Admin
      </span>
      <nav aria-label="メインナビゲーション">
        <ul class="menu menu-horizontal p-0">
          <li>
            <a href="/transactions">
              <Receipt size={18} />
              取引履歴
            </a>
          </li>
        </ul>
      </nav>
      <div class="ml-auto">
        <LogoutButton />
      </div>
    </div>
  </header>
)

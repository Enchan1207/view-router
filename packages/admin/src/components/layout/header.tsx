import { Menu } from '@lucide/hono'
import type { FC } from 'hono/jsx'

export const Header: FC = () => (
  <header class="shrink-0 border-b border-base-300 bg-base-100">
    <div class="navbar gap-2 px-4 sm:px-6">
      <label
        htmlFor="admin-drawer"
        class="btn btn-square btn-ghost drawer-button group-has-[.drawer-toggle:focus-visible]:outline-2 group-has-[.drawer-toggle:focus-visible]:outline-offset-2 lg:hidden"
        aria-label="ナビゲーションを開く"
      >
        <Menu size={22} />
      </label>
      <a href="/" class="text-lg font-semibold tracking-tight">
        VIEW-router Admin
      </a>
    </div>
  </header>
)

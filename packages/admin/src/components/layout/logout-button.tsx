import { LogOut } from '@lucide/hono'
import type { FC } from 'hono/jsx'

export const LogoutButton: FC = () => (
  <a
    href="/cdn-cgi/access/logout"
    class="btn btn-ghost btn-sm w-full justify-start"
  >
    <LogOut size={18} />
    ログアウト
  </a>
)

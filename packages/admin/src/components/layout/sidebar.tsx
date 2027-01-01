import { House, Receipt, Smartphone } from '@lucide/hono'
import type { FC } from 'hono/jsx'
import { LogoutButton } from 'src/components/layout/logout-button'

const menuItems = [
  {
    href: '/',
    label: 'ホーム',
    Icon: House,
  },
  {
    href: '/transactions',
    label: '取引履歴',
    Icon: Receipt,
  },
  {
    href: '/devices',
    label: 'デバイス管理',
    Icon: Smartphone,
  },
] as const

type MenuItem = (typeof menuItems)[number]

const NavigationItem: FC<{ item: MenuItem; path: string }> = ({
  item,
  path,
}) => {
  const active = path === item.href || path.startsWith(`${item.href}/`)
  const { Icon } = item

  return (
    <li>
      <a
        href={item.href}
        class={`py-3${active ? ' menu-active' : ''}`}
        aria-current={active ? 'page' : undefined}
      >
        <Icon size={18} />
        {item.label}
      </a>
    </li>
  )
}

export const Sidebar: FC<{ path: string }> = ({ path }) => (
  <aside class="flex min-h-full w-60 flex-col border-r border-base-300 bg-base-100 p-4">
    <nav aria-label="メインナビゲーション">
      <ul class="menu w-full gap-2 p-0">
        {menuItems.map((item) => (
          <NavigationItem key={item.href} item={item} path={path} />
        ))}
      </ul>
    </nav>
    <div class="mt-auto border-t border-base-300 pt-4">
      <LogoutButton />
    </div>
  </aside>
)

import type { FC, PropsWithChildren } from 'hono/jsx'

export const PageLayout: FC<PropsWithChildren<{ title: string }>> = ({
  title,
  children,
}) => (
  <>
    <header>
      <nav aria-label="メインナビゲーション">
        <a href="/">VIEW-router Admin</a>
        <a href="/transactions">取引履歴</a>
      </nav>
    </header>
    <main>
      <h1>{title}</h1>
      {children}
    </main>
  </>
)

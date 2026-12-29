import type { FC, PropsWithChildren } from 'hono/jsx'
import { Header } from 'src/components/layout/header'

export const PageLayout: FC<PropsWithChildren<{ title: string }>> = ({
  title,
  children,
}) => (
  <>
    <Header />
    <main class="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <h1 class="mb-6 text-2xl font-semibold tracking-tight">{title}</h1>
      {children}
    </main>
  </>
)

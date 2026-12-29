import { raw } from 'hono/html'
import type { FC, PropsWithChildren } from 'hono/jsx'
import styles from 'src/styles/main.css?inline'

export const BaseLayout: FC<PropsWithChildren<{ title: string }>> = ({
  title,
  children,
}) => (
  <html lang="ja" class="scheme-light-dark">
    <head>
      <meta charSet="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>{title} | VIEW-router Admin</title>
      {/* Static Assets と併用すると ctx.access が渡らないため、ビルド済み CSS を埋め込む */}
      <style>{raw(styles)}</style>
    </head>
    <body class="min-h-screen bg-slate-50 font-sans text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {children}
    </body>
  </html>
)

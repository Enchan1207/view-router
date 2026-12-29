import type { FC, PropsWithChildren } from 'hono/jsx'
import stylesUrl from 'src/styles/main.css?url'

export const BaseLayout: FC<PropsWithChildren<{ title: string }>> = ({
  title,
  children,
}) => (
  <html lang="ja" class="scheme-light-dark">
    <head>
      <meta charSet="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>{title} | VIEW-router Admin</title>
      <link rel="stylesheet" href={stylesUrl} />
    </head>
    <body class="min-h-screen bg-slate-50 font-sans text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {children}
    </body>
  </html>
)

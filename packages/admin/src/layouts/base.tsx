import type { FC, PropsWithChildren } from 'hono/jsx'
import stylesUrl from 'src/styles/main.css?url'

export const BaseLayout: FC<PropsWithChildren<{ title: string }>> = ({
  title,
  children,
}) => (
  <html lang="ja">
    <head>
      <meta charSet="utf-8" />
      <meta name="color-scheme" content="light dark" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>{title} | VIEW-router Admin</title>
      <link rel="stylesheet" href={stylesUrl} />
      <script
        type="module"
        src={
          import.meta.env.DEV
            ? '/src/client/index.tsx'
            : '/assets/admin-client.js'
        }
      />
    </head>
    <body class="min-h-screen bg-base-200 font-sans text-base-content">
      {children}
    </body>
  </html>
)

import type { FC, PropsWithChildren } from 'hono/jsx'

const styles = `
  :root { color-scheme: light dark; font-family: system-ui, sans-serif; }
  body { margin: 0; line-height: 1.6; }
  header { border-bottom: 1px solid GrayText; padding: 1rem clamp(1rem, 4vw, 3rem); }
  header a { color: inherit; text-decoration: none; }
  nav { display: flex; gap: 1.5rem; align-items: center; }
  main { max-width: 72rem; margin: auto; padding: 1rem clamp(1rem, 4vw, 3rem); }
  h1 { font-size: 1.65rem; margin: 0 0 1rem; }
  form { display: flex; flex-wrap: wrap; gap: 1rem; align-items: end; margin-bottom: 1.5rem; }
  label { display: grid; gap: .25rem; }
  input, button, select { font: inherit; padding: .35rem .6rem; }
  button { cursor: pointer; }
  .table-container { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; text-align: left; }
  th, td { border-bottom: 1px solid GrayText; padding: .65rem .75rem; }
  th { white-space: nowrap; }
  .amount { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .date { white-space: nowrap; font-variant-numeric: tabular-nums; }
  .pagination { display: flex; gap: 1.5rem; margin-top: 1rem; align-items: center; }
`

export const BaseLayout: FC<PropsWithChildren<{ title: string }>> = ({
  title,
  children,
}) => (
  <html lang="ja">
    <head>
      <meta charSet="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>{title} | VIEW-router Admin</title>
      <style>{styles}</style>
    </head>
    <body>{children}</body>
  </html>
)

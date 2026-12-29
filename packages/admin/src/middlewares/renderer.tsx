import { jsxRenderer } from 'hono/jsx-renderer'
import { BaseLayout } from 'src/layouts/base'
import { PageLayout } from 'src/layouts/page'

type PageRenderer = (
  content: string | Promise<string>,
  props: { title: string },
) => Response

declare module 'hono' {
  interface ContextRenderer extends PageRenderer {}
}

export const pageRenderer = jsxRenderer(({ children, title }, c) => (
  <BaseLayout title={title}>
    <PageLayout title={title} path={c.req.path}>
      {children}
    </PageLayout>
  </BaseLayout>
))

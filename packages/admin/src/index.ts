import { Hono } from 'hono'
import transactionsRoute from 'src/features/transactions/route'
import { cacheControl } from 'src/middlewares/cache'
import { pageRenderer } from 'src/middlewares/renderer'

export const app = new Hono()
  .use(cacheControl)
  .use(pageRenderer)
  .get('/', (c) => c.redirect('/transactions'))
  .route('/transactions', transactionsRoute)

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    if (ctx.access === undefined) {
      return new Response('Forbidden', {
        status: 403,
        headers: { 'Cache-Control': 'no-store' },
      })
    }

    return app.fetch(request, env, ctx)
  },
} satisfies ExportedHandler<Env>

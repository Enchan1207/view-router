import { Hono } from 'hono'

type Bindings = {
  D1: D1Database
}

const app = new Hono<{ Bindings: Bindings }>()
  .use(async (c, next) => {
    await next()
    c.header('Cache-Control', 'no-store')
  })
  .get('/', (c) => c.html('<h1>VIEW-router Admin</h1>'))

export default {
  fetch(request: Request, env: Bindings, ctx: ExecutionContext) {
    if (ctx.access === undefined) {
      return new Response('Forbidden', {
        status: 403,
        headers: { 'Cache-Control': 'no-store' },
      })
    }

    return app.fetch(request, env, ctx)
  },
} satisfies ExportedHandler<Bindings>

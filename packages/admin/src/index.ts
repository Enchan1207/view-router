import { Hono } from 'hono'
import transactionsRoute from 'src/features/transactions/route'
import { cacheControl } from 'src/middlewares/cache'
import { pageRenderer } from 'src/middlewares/renderer'

const app = new Hono()
  .use(cacheControl)
  .use(pageRenderer)
  .route('/transactions', transactionsRoute)

export default app

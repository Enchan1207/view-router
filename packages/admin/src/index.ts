import { Hono } from 'hono'
import devicesRoute from 'src/features/devices/route'
import homeRoute from 'src/features/home/route'
import transactionsRoute from 'src/features/transactions/route'
import { cacheControl } from 'src/middlewares/cache'
import { pageRenderer } from 'src/middlewares/renderer'

const app = new Hono()
  .use(cacheControl)
  .use(pageRenderer)
  .route('/', homeRoute)
  .route('/transactions', transactionsRoute)
  .route('/devices', devicesRoute)

export type AppType = typeof app

export default app

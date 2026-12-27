import { Hono } from 'hono'
import deviceRoute from 'src/features/device/route'
import registrationsRoute from 'src/features/registrations/route'
import transactionsRoute from 'src/features/transactions/route'
import { cacheControl } from 'src/middlewares/cache'

const app = new Hono()
  .use(cacheControl)
  .route('/registrations', registrationsRoute)
  .route('/device', deviceRoute)
  .route('/transactions', transactionsRoute)

export default app

import { Hono } from 'hono'

import devicesRoute from './devices/route'
import pageRoute from './page/route'
import registrationsRoute from './registrations/route'
import transactionsRoute from './transactions/route'

const app = new Hono()
  .route('/', pageRoute)
  .route('/home/registrations', registrationsRoute)
  .route('/home/devices', devicesRoute)
  .route('/home/transactions', transactionsRoute)

export default app

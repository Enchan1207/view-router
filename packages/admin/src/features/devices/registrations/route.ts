import { Hono } from 'hono'

import approveRoute from './approve/route'
import cleanupRoute from './cleanup/route'
import listRoute from './list/route'

const app = new Hono()
  .route('/', listRoute)
  .route('/approve', approveRoute)
  .route('/cleanup', cleanupRoute)

export default app

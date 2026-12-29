import { Hono } from 'hono'

import approveRoute from './approve/route'
import cleanupRoute from './cleanup/route'

const app = new Hono()
  .route('/approve', approveRoute)
  .route('/cleanup', cleanupRoute)

export default app

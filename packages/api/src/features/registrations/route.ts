import { Hono } from 'hono'

import completeRoute from './complete/route'
import getRoute from './get/route'
import startRoute from './start/route'

const app = new Hono()
  .route('/', startRoute)
  .route('/', getRoute)
  .route('/complete', completeRoute)

export default app

import { Hono } from 'hono'
import { csrf } from 'hono/csrf'

import createRoute from './create/route'
import listRoute from './list/route'

const app = new Hono()
  .use(csrf())
  .route('/', listRoute)
  .route('/create', createRoute)

export default app

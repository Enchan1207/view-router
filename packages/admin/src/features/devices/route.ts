import { Hono } from 'hono'
import { csrf } from 'hono/csrf'

import deviceRoute from './[id]/route'
import listRoute from './list/route'
import registrationsRoute from './registrations/route'

const app = new Hono()
  .use(csrf())
  .route('/', listRoute)
  .route('/registrations', registrationsRoute)
  .route('/:id', deviceRoute)

export default app

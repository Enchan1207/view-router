import { Hono } from 'hono'

import transactionIdRoute from './[id]/route'
import listRoute from './list/route'

const app = new Hono().route('/', listRoute).route('/:id', transactionIdRoute)

export default app

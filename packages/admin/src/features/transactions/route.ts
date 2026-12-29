import { Hono } from 'hono'

import listRoute from './list/route'

const app = new Hono().route('/', listRoute)

export default app

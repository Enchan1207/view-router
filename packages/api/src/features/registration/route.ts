import { Hono } from 'hono'

import startRoute from './start/route'

const app = new Hono().route('/', startRoute)

export default app

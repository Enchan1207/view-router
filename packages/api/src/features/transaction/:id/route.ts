import { Hono } from 'hono'

import getRoute from './get/route'

const app = new Hono().route('/', getRoute)

export default app

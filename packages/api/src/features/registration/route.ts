import { Hono } from 'hono'

import getRoute from './get/route'
import startRoute from './start/route'

const app = new Hono().route('/', startRoute).route('/', getRoute)

export default app

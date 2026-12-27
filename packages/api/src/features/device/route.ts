import { Hono } from 'hono'

import apnsTokenRoute from './apns-token/route'
import getRoute from './get/route'

const app = new Hono().route('/', getRoute).route('/apns-token', apnsTokenRoute)

export default app

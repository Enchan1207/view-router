import { Hono } from 'hono'

import apnsTokenRoute from './apns-token/route'

const app = new Hono().route('/apns-token', apnsTokenRoute)

export default app

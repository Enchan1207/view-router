import { Hono } from 'hono'

import revokeRoute from './revoke/route'

const app = new Hono().route('/revoke', revokeRoute)

export default app

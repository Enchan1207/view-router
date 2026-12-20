import { Hono } from 'hono'

import registrationRoute from './features/registration/route'

const app = new Hono().route('/registration', registrationRoute)

export default app

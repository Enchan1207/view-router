import { Hono } from 'hono'
import registrationRoute from 'src/features/registration/route'
import { configureLogger } from 'src/lib/logger'

configureLogger()

const app = new Hono().route('/registration', registrationRoute)

export default app

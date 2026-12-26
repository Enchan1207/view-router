import { Hono } from 'hono'
import registrationRoute from 'src/features/registration/route'
import { cacheControl } from 'src/middlewares/cache'

const app = new Hono()
  .use(cacheControl)
  .route('/registration', registrationRoute)

export default app

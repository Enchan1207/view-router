import { Hono } from 'hono'
import registrationRoute from 'src/features/registration/route'
import { cacheControlMiddleware } from 'src/middlewares/cache'

const app = new Hono()
  .use(cacheControlMiddleware)
  .route('/registration', registrationRoute)

export default app

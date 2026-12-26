import { Hono } from 'hono'
import deviceRoute from 'src/features/device/route'
import registrationRoute from 'src/features/registration/route'
import { cacheControl } from 'src/middlewares/cache'

const app = new Hono()
  .use(cacheControl)
  .route('/registration', registrationRoute)
  .route('/device', deviceRoute)

export default app

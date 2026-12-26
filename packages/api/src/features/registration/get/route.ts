import { Hono } from 'hono'
import { consoleLogger } from 'src/middlewares/logger'
import { validator } from 'src/middlewares/validator'

import { GetDeviceRegistrationQuerySchema } from './schema'

const app = new Hono()
  .use(consoleLogger)
  .get('/', validator('query', GetDeviceRegistrationQuerySchema), (c) => {
    const token = c.req.valid('query').token
    // TODO
    return c.json({ token })
  })

export default app

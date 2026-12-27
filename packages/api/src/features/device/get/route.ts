import { Hono } from 'hono'
import { deviceAuth } from 'src/middlewares/device-auth'

import type { GetDeviceResponse } from './schema'

const app = new Hono().get('/', deviceAuth, (c) => {
  const { device } = c.get('auth')

  return c.json({
    id: device.id,
    created_at: device.createdAt,
    apns_token_registered: device.apnsToken !== null,
  } satisfies GetDeviceResponse)
})

export default app

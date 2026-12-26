import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import type { Device, DeviceAccessToken } from '@view-router/domain/device'
import { hashDeviceAccessToken } from '@view-router/domain/device/logic'
import { createMiddleware } from 'hono/factory'
import { findDeviceByAccessTokenHash } from 'src/repositories/device'
import { BearerAuthorizationHeaderValueSchema } from 'src/schemas/authorization'
import * as v from 'valibot'

type Variables = {
  db: DrizzleDatabase
  auth: {
    device: Device
  }
}

export const deviceAuth = createMiddleware<{ Variables: Variables }>(
  async (c, next) => {
    const token = v.safeParse(
      BearerAuthorizationHeaderValueSchema,
      c.req.header('Authorization'),
    )

    const device = token.success
      ? await findDeviceByAccessTokenHash(c.get('db'))(
          hashDeviceAccessToken(token.output as DeviceAccessToken),
        )
      : undefined

    if (device === undefined) {
      c.header('WWW-Authenticate', 'Bearer')
      return c.json({ message: 'Unauthorized' }, 401)
    }

    c.set('auth', { device })
    return next()
  },
)

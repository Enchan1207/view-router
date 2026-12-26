import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import type { Device, DeviceAccessToken } from '@view-router/domain/device'
import { hashDeviceAccessToken } from '@view-router/domain/device/logic'
import type { MiddlewareHandler } from 'hono'
import { every } from 'hono/combine'
import { createMiddleware } from 'hono/factory'
import { findDeviceByAccessTokenHash } from 'src/repositories/device'
import { BearerAuthorizationHeaderValueSchema } from 'src/schemas/authorization'
import * as v from 'valibot'

import { d1Database } from './db'

type Variables = {
  db: DrizzleDatabase
  auth: {
    device: Device
  }
}

const retrieveDeviceFromToken = createMiddleware<{ Variables: Variables }>(
  async (c, next) => {
    if ((c.get('auth') as unknown) !== undefined) {
      return next()
    }

    const db = c.get('db')
    const headerRaw = c.req.header('Authorization')

    const token = v.safeParse(BearerAuthorizationHeaderValueSchema, headerRaw)

    if (!token.success) {
      c.header('WWW-Authenticate', 'Bearer')
      return c.json({ message: 'Unauthorized' }, 401)
    }

    const tokenHash = hashDeviceAccessToken(token.output as DeviceAccessToken)
    const device = await findDeviceByAccessTokenHash(db)(tokenHash)

    if (device === undefined) {
      c.header('WWW-Authenticate', 'Bearer')
      return c.json({ message: 'Unauthorized' }, 401)
    }

    c.set('auth', { device })
    return next()
  },
)

export const deviceAuth: MiddlewareHandler<{ Variables: Variables }> = every(
  d1Database,
  retrieveDeviceFromToken,
)

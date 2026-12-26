import crypto from 'node:crypto'

import type { Timestamp } from '@view-router/foundation/date'

import type { Device, DeviceAccessToken, DeviceAccessTokenHash } from '.'
import { createDeviceId } from '.'

const generateDeviceAccessToken = () =>
  crypto.randomBytes(32).toString('base64url') as DeviceAccessToken

export const hashDeviceAccessToken = (token: DeviceAccessToken) =>
  crypto
    .createHash('sha256')
    .update(token, 'utf8')
    .digest('hex') as DeviceAccessTokenHash

export const createDevice = (now: Timestamp): [Device, DeviceAccessToken] => {
  const accessToken = generateDeviceAccessToken()

  const device: Device = {
    id: createDeviceId(),
    accessTokenHash: hashDeviceAccessToken(accessToken),
    createdAt: now,
  }

  return [device, accessToken]
}

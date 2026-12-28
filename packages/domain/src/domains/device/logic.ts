import crypto from 'node:crypto'

import type { Timestamp } from '@view-router/foundation/date'

import type {
  APNsToken,
  Device,
  DeviceAccessToken,
  DeviceAccessTokenHash,
  SubscribedDevice,
} from '.'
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
    apnsToken: null,
    createdAt: now,
    updatedAt: now,
  }

  return [device, accessToken]
}

export const registerAPNsToken =
  (now: Timestamp) =>
  (device: Device, token: APNsToken): SubscribedDevice => ({
    ...device,
    apnsToken: token,
    updatedAt: now,
  })

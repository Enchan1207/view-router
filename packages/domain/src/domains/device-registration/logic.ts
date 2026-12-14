import crypto from 'node:crypto'

import type { DeviceRegistrationToken, DeviceRegistrationTokenHash } from '.'

export const generateDeviceRegistrationToken = () =>
  crypto.randomBytes(32).toString('base64url') as DeviceRegistrationToken

export const hashDeviceRegistrationToken = (token: DeviceRegistrationToken) =>
  crypto
    .createHash('sha256')
    .update(token, 'utf8')
    .digest('hex') as DeviceRegistrationTokenHash

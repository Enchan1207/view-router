import crypto from 'node:crypto'

import type {
  DeviceRegistrationCode,
  DeviceRegistrationToken,
  DeviceRegistrationTokenHash,
} from '.'

const DeviceRegistrationCodeCharacters = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

export const generateDeviceRegistrationCode = () =>
  Array.from(
    { length: 8 },
    () =>
      DeviceRegistrationCodeCharacters[
        crypto.randomInt(DeviceRegistrationCodeCharacters.length)
      ],
  ).join('') as DeviceRegistrationCode

export const generateDeviceRegistrationToken = () =>
  crypto.randomBytes(32).toString('base64url') as DeviceRegistrationToken

export const hashDeviceRegistrationToken = (token: DeviceRegistrationToken) =>
  crypto
    .createHash('sha256')
    .update(token, 'utf8')
    .digest('hex') as DeviceRegistrationTokenHash

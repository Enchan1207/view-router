import crypto from 'node:crypto'

import type { Timestamp } from '@view-router/foundation/date'
import { fromTimestamp } from '@view-router/foundation/date'

import type {
  DeviceRegistrationCode,
  DeviceRegistrationToken,
  DeviceRegistrationTokenHash,
  PendingDeviceRegistration,
} from '.'
import { createDeviceRegistrationId } from '.'

const DeviceRegistrationCodeCharacters = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

const generateDeviceRegistrationCode = () =>
  Array.from(
    { length: 8 },
    () =>
      DeviceRegistrationCodeCharacters[
        crypto.randomInt(DeviceRegistrationCodeCharacters.length)
      ],
  ).join('') as DeviceRegistrationCode

const generateDeviceRegistrationToken = () =>
  crypto.randomBytes(32).toString('base64url') as DeviceRegistrationToken

const hashDeviceRegistrationToken = (token: DeviceRegistrationToken) =>
  crypto
    .createHash('sha256')
    .update(token, 'utf8')
    .digest('hex') as DeviceRegistrationTokenHash

/**
 * 新規デバイス登録を作成する
 * @param now 日時
 * @returns [デバイス登録エンティティ, デバイス登録トークン]
 */
export const provisionDeviceRegistration = (
  now: Timestamp,
): [PendingDeviceRegistration, DeviceRegistrationToken] => {
  const registrationToken = generateDeviceRegistrationToken()
  const registrationCode = generateDeviceRegistrationCode()

  const expiresAt = fromTimestamp(now).add(10, 'minute').timestamp()

  const registration: PendingDeviceRegistration = {
    id: createDeviceRegistrationId(),

    state: 'pending',
    code: registrationCode,
    tokenHash: hashDeviceRegistrationToken(registrationToken),
    expiresAt,

    createdAt: now,
    updatedAt: now,
  }

  return [registration, registrationToken]
}

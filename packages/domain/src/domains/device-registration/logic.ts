import crypto from 'node:crypto'

import type { Timestamp } from '@view-router/foundation/date'
import { fromTimestamp } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'

import type {
  ApprovedDeviceRegistration,
  DeviceRegistration,
  DeviceRegistrationCode,
  DeviceRegistrationToken,
  DeviceRegistrationTokenHash,
  PendingDeviceRegistration,
} from '.'
import { createDeviceRegistrationId } from '.'
import {
  DeviceRegistrationAlreadyApprovedError,
  DeviceRegistrationAlreadyConsumedError,
  DeviceRegistrationExpiredError,
} from './errors'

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

export const hashDeviceRegistrationToken = (token: DeviceRegistrationToken) =>
  crypto
    .createHash('sha256')
    .update(token, 'utf8')
    .digest('hex') as DeviceRegistrationTokenHash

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

export const validateDeviceRegistration =
  (now: Timestamp) =>
  (
    registration: DeviceRegistration,
  ): Result.Result<
    PendingDeviceRegistration | ApprovedDeviceRegistration,
    DeviceRegistrationExpiredError | DeviceRegistrationAlreadyConsumedError
  > => {
    if (registration.state === 'consumed') {
      return Result.fail(
        new DeviceRegistrationAlreadyConsumedError(
          'デバイス登録は消費済みです',
          { id: registration.id },
        ),
      )
    }

    if (now >= registration.expiresAt) {
      return Result.fail(
        new DeviceRegistrationExpiredError('デバイス登録は期限切れです', {
          id: registration.id,
        }),
      )
    }

    return Result.succeed(registration)
  }

export const approveDeviceRegistration =
  (now: Timestamp) =>
  (
    registration: DeviceRegistration,
  ): Result.Result<
    ApprovedDeviceRegistration,
    | DeviceRegistrationExpiredError
    | DeviceRegistrationAlreadyConsumedError
    | DeviceRegistrationAlreadyApprovedError
  > =>
    Result.pipe(
      validateDeviceRegistration(now)(registration),
      Result.andThen((valid) => {
        if (valid.state === 'approved') {
          return Result.fail(
            new DeviceRegistrationAlreadyApprovedError(
              'デバイス登録は承認済みです',
              { id: valid.id },
            ),
          )
        }

        return Result.succeed({
          ...valid,
          state: 'approved' as const,
          updatedAt: now,
        })
      }),
    )

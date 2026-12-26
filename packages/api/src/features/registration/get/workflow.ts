import type {
  ApprovedDeviceRegistration,
  DeviceRegistration,
  DeviceRegistrationToken,
  DeviceRegistrationTokenHash,
  PendingDeviceRegistration,
} from '@view-router/domain/device-registration'
import type {
  DeviceRegistrationAlreadyConsumedError,
  DeviceRegistrationExpiredError,
} from '@view-router/domain/device-registration/errors'
import {
  hashDeviceRegistrationToken,
  validateDeviceRegistration,
} from '@view-router/domain/device-registration/logic'
import type { Timestamp } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'

import { DeviceRegistrationNotFoundError } from './errors'

// MARK: step types

export type GetDeviceRegistrationCommand = {
  input: {
    token: string
  }
  context: {
    now: Timestamp
  }
}

type DeviceRegistrationResolved = {
  input: {
    registration: DeviceRegistration
  }
  context: {
    now: Timestamp
  }
}

type DeviceRegistrationValidated = {
  input: {
    registration: PendingDeviceRegistration | ApprovedDeviceRegistration
  }
  context: {
    now: Timestamp
  }
}

export type DeviceRegistrationRetrievedEvent = {
  registration: PendingDeviceRegistration | ApprovedDeviceRegistration
}

// MARK: effects

type Effects = {
  findDeviceRegistration: (
    tokenHash: DeviceRegistrationTokenHash,
  ) => Promise<DeviceRegistration | undefined>
}

// MARK: definitions

const resolveDeviceRegistration =
  (effect: Effects) =>
  async (
    command: GetDeviceRegistrationCommand,
  ): Result.ResultAsync<
    DeviceRegistrationResolved,
    DeviceRegistrationNotFoundError
  > => {
    const tokenHash = hashDeviceRegistrationToken(
      command.input.token as DeviceRegistrationToken,
    )

    const registration = await effect.findDeviceRegistration(tokenHash)

    if (registration === undefined) {
      return Result.fail(
        new DeviceRegistrationNotFoundError('デバイス登録が見つかりません', {
          cause: { token: command.input.token },
        }),
      )
    }

    return Result.succeed({
      input: {
        registration,
      },
      context: command.context,
    })
  }

const validateRegistrationState = (
  command: DeviceRegistrationResolved,
): Result.Result<
  DeviceRegistrationValidated,
  DeviceRegistrationExpiredError | DeviceRegistrationAlreadyConsumedError
> =>
  Result.pipe(
    validateDeviceRegistration(command.context.now)(command.input.registration),
    Result.map((registration) => ({
      input: { registration },
      context: command.context,
    })),
  )

const createEvent = (
  command: DeviceRegistrationValidated,
): DeviceRegistrationRetrievedEvent => ({
  registration: command.input.registration,
})

export const createGetDeviceRegistrationWorkflow =
  (effects: Effects) =>
  (
    command: GetDeviceRegistrationCommand,
  ): Result.ResultAsync<
    DeviceRegistrationRetrievedEvent,
    | DeviceRegistrationNotFoundError
    | DeviceRegistrationExpiredError
    | DeviceRegistrationAlreadyConsumedError
  > =>
    Result.pipe(
      Result.succeed(command),
      Result.andThen(resolveDeviceRegistration(effects)),
      Result.andThen(validateRegistrationState),
      Result.map(createEvent),
    )

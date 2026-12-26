// MARK: step types

import type { Device } from '@view-router/domain/device'
import { createDeviceId } from '@view-router/domain/device'
import type {
  ApprovedDeviceRegistration,
  ConsumedDeviceRegistration,
  DeviceRegistration,
  DeviceRegistrationToken,
  DeviceRegistrationTokenHash,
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

import {
  DeviceRegistrationCompletionConflictError,
  DeviceRegistrationNotFoundError,
} from './errors'

export type CompleteDeviceRegistrationCommand = {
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
    registration: ApprovedDeviceRegistration
  }
  context: {
    now: Timestamp
  }
}

type DeviceRegistrationCompleted = {
  input: {
    registration: ConsumedDeviceRegistration
    device: Device
  }
  context: {
    now: Timestamp
  }
}

export type DeviceRegistrationCompletedEvent = {
  device: Device
}

// MARK: effects

type Effects = {
  findDeviceRegistration: (
    tokenHash: DeviceRegistrationTokenHash,
  ) => Promise<DeviceRegistration | undefined>

  commitDeviceRegistration: (input: {
    registration: ConsumedDeviceRegistration
    device: Device
  }) => Result.ResultAsync<
    [ConsumedDeviceRegistration, Device],
    DeviceRegistrationCompletionConflictError
  >
}

// MARK: definitions

const resolveDeviceRegistration =
  (effect: Effects) =>
  async (
    command: CompleteDeviceRegistrationCommand,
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
  | DeviceRegistrationExpiredError
  | DeviceRegistrationAlreadyConsumedError
  | DeviceRegistrationCompletionConflictError
> =>
  Result.pipe(
    validateDeviceRegistration(command.context.now)(command.input.registration),
    Result.andThen((registration) => {
      if (registration.state !== 'approved') {
        return Result.fail(
          new DeviceRegistrationCompletionConflictError(
            'デバイス登録は承認されていません',
            { id: registration.id },
          ),
        )
      }

      return Result.succeed({
        input: { registration },
        context: command.context,
      })
    }),
  )

const completeDeviceRegistration =
  (effects: Effects) =>
  (
    command: DeviceRegistrationValidated,
  ): Result.ResultAsync<
    DeviceRegistrationCompleted,
    DeviceRegistrationCompletionConflictError
  > =>
    Result.pipe(
      Result.succeed(command),
      Result.map((cmd) => {
        const registration: ConsumedDeviceRegistration = {
          ...cmd.input.registration,
          state: 'consumed',
          updatedAt: cmd.context.now,
        }

        const device: Device = {
          id: createDeviceId(),
          createdAt: cmd.context.now,
        }

        return { registration, device }
      }),
      Result.andThen(effects.commitDeviceRegistration),
      Result.map(([consumed, device]) => ({
        input: {
          registration: consumed,
          device,
        },
        context: command.context,
      })),
    )

const createEvent = (
  command: DeviceRegistrationCompleted,
): DeviceRegistrationCompletedEvent => ({
  device: command.input.device,
})

export const createCompleteDeviceRegistrationWorkflow =
  (effects: Effects) =>
  (
    command: CompleteDeviceRegistrationCommand,
  ): Result.ResultAsync<
    DeviceRegistrationCompletedEvent,
    | DeviceRegistrationNotFoundError
    | DeviceRegistrationExpiredError
    | DeviceRegistrationAlreadyConsumedError
    | DeviceRegistrationCompletionConflictError
  > =>
    Result.pipe(
      Result.succeed(command),
      Result.andThen(resolveDeviceRegistration(effects)),
      Result.andThen(validateRegistrationState),
      Result.andThen(completeDeviceRegistration(effects)),
      Result.map(createEvent),
    )

import type {
  DeviceRegistrationToken,
  PendingDeviceRegistration,
} from '@view-router/domain/device-registration'
import { createDeviceRegistrationId } from '@view-router/domain/device-registration'
import {
  generateDeviceRegistrationCode,
  generateDeviceRegistrationToken,
  hashDeviceRegistrationToken,
} from '@view-router/domain/device-registration/logic'
import type { Timestamp } from '@view-router/foundation/date'
import { fromTimestamp } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'

// MARK: step types

export type StartDeviceRegistrationCommand = {
  // This workflow has no input

  context: {
    now: Timestamp
  }
}

type DeviceRegistrationProvisioned = {
  input: {
    registration: PendingDeviceRegistration
    token: DeviceRegistrationToken
  }
  context: {
    now: Timestamp
  }
}

export type DeviceRegistrationStartedEvent = {
  registration: PendingDeviceRegistration
  token: DeviceRegistrationToken
}

// MARK: effects

type Effects = {
  saveDeviceRegistration: (
    registration: PendingDeviceRegistration,
  ) => Promise<PendingDeviceRegistration>
}

// MARK: definitions

const createPendingRegistration = (
  command: StartDeviceRegistrationCommand,
): DeviceRegistrationProvisioned => {
  const registrationToken = generateDeviceRegistrationToken()
  const registrationCode = generateDeviceRegistrationCode()

  const expiresAt = fromTimestamp(command.context.now)
    .add(10, 'minute')
    .timestamp()

  const registration: PendingDeviceRegistration = {
    id: createDeviceRegistrationId(),

    state: 'pending',
    code: registrationCode,
    tokenHash: hashDeviceRegistrationToken(registrationToken),
    expiresAt,

    createdAt: command.context.now,
    updatedAt: command.context.now,
  }

  return {
    input: {
      registration,
      token: registrationToken,
    },
    context: command.context,
  }
}

const saveDeviceRegistration =
  (effects: Effects) =>
  async (
    command: DeviceRegistrationProvisioned,
  ): Promise<DeviceRegistrationProvisioned> => {
    await effects.saveDeviceRegistration(command.input.registration)

    return command
  }

const createEvent = (
  command: DeviceRegistrationProvisioned,
): DeviceRegistrationStartedEvent => {
  return {
    registration: command.input.registration,
    token: command.input.token,
  }
}

export const createStartDeviceRegistrationWorkflow =
  (effects: Effects) =>
  (
    command: StartDeviceRegistrationCommand,
  ): Result.ResultAsync<DeviceRegistrationStartedEvent, never> =>
    Result.pipe(
      Result.succeed(command),
      Result.map(createPendingRegistration),
      Result.andThenPromise(saveDeviceRegistration(effects)),
      Result.map(createEvent),
    )

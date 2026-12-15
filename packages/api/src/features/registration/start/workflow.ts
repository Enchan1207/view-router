import type {
  DeviceRegistrationToken,
  PendingDeviceRegistration,
} from '@view-router/domain/device-registration'
import { provisionDeviceRegistration } from '@view-router/domain/device-registration/logic'
import type { Timestamp } from '@view-router/foundation/date'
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

const createDeviceRegistration = (
  command: StartDeviceRegistrationCommand,
): DeviceRegistrationProvisioned => {
  const [registration, token] = provisionDeviceRegistration(command.context.now)

  return {
    input: {
      registration,
      token,
    },
    context: command.context,
  }
}

const persistDeviceRegistration =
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
      Result.map(createDeviceRegistration),
      Result.andThenPromise(persistDeviceRegistration(effects)),
      Result.map(createEvent),
    )

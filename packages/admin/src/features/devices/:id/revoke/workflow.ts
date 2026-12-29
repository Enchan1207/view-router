import type { DeviceId } from '@view-router/domain/device'
import { Result } from '@view-router/foundation/result'

import type { DeviceNotFoundError } from './errors'

// MARK: step types

export type RevokeDeviceCommand = {
  input: {
    id: DeviceId
  }
  // this workflow has no context
}

type DeviceDeleted = {
  input: {
    id: DeviceId
  }
}

export type DeviceRevokedEvent = {
  id: DeviceId
}

// MARK: effects

type Effects = {
  deleteDevice: (
    id: DeviceId,
  ) => Result.ResultAsync<DeviceId, DeviceNotFoundError>
}

// MARK: definitions

const deleteDevice =
  (effects: Effects) =>
  (
    command: RevokeDeviceCommand,
  ): Result.ResultAsync<DeviceDeleted, DeviceNotFoundError> =>
    Result.pipe(
      effects.deleteDevice(command.input.id),
      Result.map((id) => ({ input: { id } })),
    )

const createEvent = (command: DeviceDeleted): DeviceRevokedEvent => ({
  id: command.input.id,
})

export const createRevokeDeviceWorkflow =
  (effects: Effects) =>
  (
    command: RevokeDeviceCommand,
  ): Result.ResultAsync<DeviceRevokedEvent, DeviceNotFoundError> =>
    Result.pipe(
      Result.succeed(command),
      Result.andThen(deleteDevice(effects)),
      Result.map(createEvent),
    )

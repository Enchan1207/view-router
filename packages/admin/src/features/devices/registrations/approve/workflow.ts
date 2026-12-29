import type {
  ApprovedDeviceRegistration,
  DeviceRegistration,
  DeviceRegistrationId,
} from '@view-router/domain/device-registration'
import type {
  DeviceRegistrationAlreadyApprovedError,
  DeviceRegistrationAlreadyConsumedError,
  DeviceRegistrationExpiredError,
} from '@view-router/domain/device-registration/errors'
import { approveDeviceRegistration } from '@view-router/domain/device-registration/logic'
import type { Timestamp } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'

import type {
  DeviceRegistrationApprovalConflictError,
  DeviceRegistrationNotFoundError,
} from './errors'

// MARK: step types

export type ApproveRegistrationCommand = {
  input: {
    id: DeviceRegistrationId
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

type DeviceRegistrationApproved = {
  input: {
    registration: ApprovedDeviceRegistration
  }
  context: {
    now: Timestamp
  }
}

export type DeviceRegistrationApprovedEvent = {
  id: DeviceRegistrationId
}

// MARK: effects

type Effects = {
  findRegistration: (
    id: DeviceRegistrationId,
  ) => Result.ResultAsync<DeviceRegistration, DeviceRegistrationNotFoundError>
  updateRegistration: (
    registration: ApprovedDeviceRegistration,
  ) => Result.ResultAsync<
    ApprovedDeviceRegistration,
    DeviceRegistrationApprovalConflictError
  >
}

// MARK: definitions

const resolveDeviceRegistration =
  (effects: Effects) =>
  (
    command: ApproveRegistrationCommand,
  ): Result.ResultAsync<
    DeviceRegistrationResolved,
    DeviceRegistrationNotFoundError
  > =>
    Result.pipe(
      effects.findRegistration(command.input.id),
      Result.map((registration) => ({
        input: { registration },
        context: command.context,
      })),
    )

const approveRegistration = (
  command: DeviceRegistrationResolved,
): Result.Result<
  DeviceRegistrationApproved,
  | DeviceRegistrationAlreadyApprovedError
  | DeviceRegistrationAlreadyConsumedError
  | DeviceRegistrationExpiredError
> =>
  Result.pipe(
    approveDeviceRegistration(command.context.now)(command.input.registration),
    Result.map((registration) => ({
      input: { registration },
      context: command.context,
    })),
  )

const persistDeviceRegistration =
  (effects: Effects) =>
  (
    command: DeviceRegistrationApproved,
  ): Result.ResultAsync<
    DeviceRegistrationApproved,
    DeviceRegistrationApprovalConflictError
  > =>
    Result.pipe(
      effects.updateRegistration(command.input.registration),
      Result.map((registration) => ({
        input: { registration },
        context: command.context,
      })),
    )

const createEvent = (
  command: DeviceRegistrationApproved,
): DeviceRegistrationApprovedEvent => ({
  id: command.input.registration.id,
})

export const createApproveRegistrationWorkflow =
  (effects: Effects) =>
  (
    command: ApproveRegistrationCommand,
  ): Result.ResultAsync<
    DeviceRegistrationApprovedEvent,
    | DeviceRegistrationNotFoundError
    | DeviceRegistrationApprovalConflictError
    | DeviceRegistrationAlreadyApprovedError
    | DeviceRegistrationAlreadyConsumedError
    | DeviceRegistrationExpiredError
  > =>
    Result.pipe(
      Result.succeed(command),
      Result.andThen(resolveDeviceRegistration(effects)),
      Result.andThen(approveRegistration),
      Result.andThen(persistDeviceRegistration(effects)),
      Result.map(createEvent),
    )

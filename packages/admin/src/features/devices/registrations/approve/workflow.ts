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

import {
  RegistrationApprovalConflictError,
  RegistrationNotFoundError,
} from './errors'

type Effects = {
  findRegistration: (
    id: DeviceRegistrationId,
  ) => Promise<DeviceRegistration | undefined>
  updateRegistration: (
    registration: ApprovedDeviceRegistration,
  ) => Promise<boolean>
}

export type ApproveRegistrationCommand = {
  input: { id: DeviceRegistrationId }
  context: { now: Timestamp }
}

type ApprovalError =
  | RegistrationNotFoundError
  | RegistrationApprovalConflictError
  | DeviceRegistrationAlreadyApprovedError
  | DeviceRegistrationAlreadyConsumedError
  | DeviceRegistrationExpiredError

export const createApproveRegistrationWorkflow =
  (effects: Effects) =>
  async (
    command: ApproveRegistrationCommand,
  ): Result.ResultAsync<{ id: DeviceRegistrationId }, ApprovalError> => {
    const registration = await effects.findRegistration(command.input.id)

    if (registration === undefined) {
      return Result.fail(new RegistrationNotFoundError('登録が見つかりません'))
    }

    const approved = approveDeviceRegistration(command.context.now)(
      registration,
    )
    if (Result.isFailure(approved)) {
      return approved
    }

    const updated = await effects.updateRegistration(approved.value)
    if (!updated) {
      return Result.fail(
        new RegistrationApprovalConflictError('登録の承認処理が競合しました'),
      )
    }

    return Result.succeed({ id: registration.id })
  }

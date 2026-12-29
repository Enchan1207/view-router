import type { DeviceId } from '@view-router/domain/device'
import { Result } from '@view-router/foundation/result'

import { DeviceNotFoundError } from './errors'

type Effects = {
  deleteDevice: (id: DeviceId) => Promise<boolean>
}

export const createRevokeDeviceWorkflow =
  (effects: Effects) =>
  async (command: {
    input: { id: DeviceId }
  }): Result.ResultAsync<{ id: DeviceId }, DeviceNotFoundError> => {
    const removed = await effects.deleteDevice(command.input.id)

    return removed
      ? Result.succeed({ id: command.input.id })
      : Result.fail(new DeviceNotFoundError('デバイスが見つかりません'))
  }

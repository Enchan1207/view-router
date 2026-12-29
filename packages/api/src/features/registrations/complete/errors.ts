import type { DeviceRegistrationId } from '@view-router/domain/device-registration'
import { WorkflowError } from '@view-router/foundation/errors/workflow'

export class DeviceRegistrationNotFoundError extends WorkflowError {
  public readonly code = 'workflow.device_registration.not_found'

  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'DeviceRegistrationNotFoundError'
  }
}

export class DeviceRegistrationCompletionConflictError extends WorkflowError {
  public readonly code = 'workflow.device_registration.completion_conflicted'

  public readonly id: DeviceRegistrationId

  public constructor(
    message: string,
    options: ErrorOptions & { id: DeviceRegistrationId },
  ) {
    super(message, options)
    this.name = 'DeviceRegistrationCompletionConflictError'
    this.id = options.id
  }
}

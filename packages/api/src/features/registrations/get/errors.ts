import { WorkflowError } from '@view-router/foundation/errors/workflow'

export class DeviceRegistrationNotFoundError extends WorkflowError {
  public readonly code = 'workflow.device_registration.not_found'

  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'DeviceRegistrationNotFoundError'
  }
}

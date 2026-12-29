import { WorkflowError } from '@view-router/foundation/errors/workflow'

export class DeviceNotFoundError extends WorkflowError {
  public readonly code = 'workflow.device.not_found'

  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'DeviceNotFoundError'
  }
}

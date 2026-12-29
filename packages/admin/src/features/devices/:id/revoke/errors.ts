import { WorkflowError } from 'src/lib/errors/workflow'

export class DeviceNotFoundError extends WorkflowError {
  public readonly code = 'workflow.device_not_found'

  public constructor(message: string) {
    super(message)
    this.name = 'DeviceNotFoundError'
  }
}

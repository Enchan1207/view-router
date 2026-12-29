import { WorkflowError } from '@view-router/foundation/errors/workflow'

export class ValidationError extends WorkflowError {
  public readonly code = 'workflow.transaction.list.validation'

  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'ValidationError'
  }
}

import { WorkflowError } from '@view-router/foundation/errors/workflow'

export class TransactionNotFoundError extends WorkflowError {
  public readonly code = 'workflow.transaction.not_found'

  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'TransactionNotFoundError'
  }
}

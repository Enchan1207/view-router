import type { CodedError } from '@view-router/foundation/error'

// oxlint-disable-next-line no-restricted-globals
export abstract class WorkflowError extends Error implements CodedError {
  public abstract readonly code: `workflow.${string}`

  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'WorkflowError'
  }
}

import { WorkflowError } from 'src/lib/errors/workflow'

export class RegistrationNotFoundError extends WorkflowError {
  public readonly code = 'workflow.registration_not_found'

  public constructor(message: string) {
    super(message)
    this.name = 'RegistrationNotFoundError'
  }
}

export class RegistrationApprovalConflictError extends WorkflowError {
  public readonly code = 'workflow.registration_approval_conflict'

  public constructor(message: string) {
    super(message)
    this.name = 'RegistrationApprovalConflictError'
  }
}

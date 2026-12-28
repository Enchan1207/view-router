import { DomainError } from '../../lib/error'

export class TransactionExtractionError extends DomainError {
  public readonly code = 'domain.email.transaction_extraction'

  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'TransactionExtractionError'
  }
}

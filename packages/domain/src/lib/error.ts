import type { CodedError } from '@view-router/foundation/error'

// oxlint-disable-next-line no-restricted-globals
export abstract class DomainError extends Error implements CodedError {
  public abstract readonly code: `domain.${string}`

  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'DomainError'
  }
}

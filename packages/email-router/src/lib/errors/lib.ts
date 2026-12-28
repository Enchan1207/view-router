import type { CodedError } from '@view-router/foundation/error'

// oxlint-disable-next-line no-restricted-globals
export abstract class LibError extends Error implements CodedError {
  public abstract code: `lib.${string}`

  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'LibError'
  }
}

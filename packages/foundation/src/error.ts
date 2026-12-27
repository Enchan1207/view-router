export interface CodedError extends Error {
  readonly code: string
}

export const isCodedError = (error: unknown): error is CodedError => {
  // oxlint-disable-next-line no-restricted-globals
  if (!(error instanceof Error)) {
    return false
  }

  if (!('code' in error)) {
    return false
  }

  if (typeof error.code !== 'string') {
    return false
  }

  return true
}

// oxlint-disable-next-line no-restricted-globals
export abstract class FoundationError extends Error implements CodedError {
  public abstract readonly code: `foundation.${string}`

  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'FoundationError'
  }
}

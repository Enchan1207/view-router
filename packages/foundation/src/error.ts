export interface CodedError extends Error {
  readonly code: string
}

export const isCodedError = (error: unknown): error is CodedError => {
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

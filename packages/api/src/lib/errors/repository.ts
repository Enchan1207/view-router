// oxlint-disable-next-line no-restricted-globals
abstract class RepositoryError extends Error {
  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'RepositoryError'
  }
}

export class RepositoryUnexpectedError extends RepositoryError {
  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'RepositoryUnexpectedError'
  }
}

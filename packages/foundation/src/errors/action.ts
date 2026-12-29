// oxlint-disable-next-line no-restricted-globals
export class ActionUnexpectedError extends Error {
  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'ActionUnexpectedError'
  }
}

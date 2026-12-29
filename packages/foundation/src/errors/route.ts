// oxlint-disable-next-line no-restricted-globals
export class RouteUnexpectedError extends Error {
  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'RouteUnexpectedError'
  }
}

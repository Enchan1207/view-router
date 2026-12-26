export class DeviceRegistrationExpiredError extends Error {
  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'DeviceRegistrationExpiredError'
  }
}

export class DeviceRegistrationAlreadyConsumedError extends Error {
  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'DeviceRegistrationAlreadyConsumedError'
  }
}

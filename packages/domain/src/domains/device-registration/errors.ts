import type { DeviceRegistrationId } from '.'

export class DeviceRegistrationExpiredError extends Error {
  public readonly id: DeviceRegistrationId

  public constructor(
    message: string,
    options: ErrorOptions & { id: DeviceRegistrationId },
  ) {
    super(message, options)
    this.name = 'DeviceRegistrationExpiredError'
    this.id = options.id
  }
}

export class DeviceRegistrationAlreadyConsumedError extends Error {
  public readonly id: DeviceRegistrationId

  public constructor(
    message: string,
    options: ErrorOptions & { id: DeviceRegistrationId },
  ) {
    super(message, options)
    this.name = 'DeviceRegistrationAlreadyConsumedError'
    this.id = options.id
  }
}

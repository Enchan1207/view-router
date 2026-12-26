import type { DeviceRegistrationId } from '@view-router/domain/device-registration'

export class DeviceRegistrationNotFoundError extends Error {
  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'DeviceRegistrationNotFoundError'
  }
}

export class DeviceRegistrationCompletionConflictError extends Error {
  public readonly id: DeviceRegistrationId

  public constructor(
    message: string,
    options: ErrorOptions & { id: DeviceRegistrationId },
  ) {
    super(message, options)
    this.name = 'DeviceRegistrationCompletionConflictError'
    this.id = options.id
  }
}

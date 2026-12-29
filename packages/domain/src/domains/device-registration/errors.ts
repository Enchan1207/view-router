import { DomainError } from '../../lib/error'
import type { DeviceRegistrationId } from '.'

export class DeviceRegistrationExpiredError extends DomainError {
  public readonly code = 'domain.device_registration.expired'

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

export class DeviceRegistrationAlreadyConsumedError extends DomainError {
  public readonly code = 'domain.device_registration.already_consumed'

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

export class DeviceRegistrationAlreadyApprovedError extends DomainError {
  public readonly code = 'domain.device_registration.already_approved'

  public readonly id: DeviceRegistrationId

  public constructor(
    message: string,
    options: ErrorOptions & { id: DeviceRegistrationId },
  ) {
    super(message, options)
    this.name = 'DeviceRegistrationAlreadyApprovedError'
    this.id = options.id
  }
}

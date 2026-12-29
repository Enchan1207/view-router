import { LibError } from '@view-router/foundation/errors/lib'

export class APNsTokenExpiredError extends LibError {
  public readonly code = 'lib.push_notification.token_expired'

  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'APNsTokenExpiredError'
  }
}

// oxlint-disable-next-line no-restricted-globals
export class PushNotificationSenderUnexpectedError extends Error {
  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'PushNotificationSenderUnexpectedError'
  }
}

export class APNsNotificationRejectedError extends LibError {
  public readonly code = 'lib.push_notification.rejected'

  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'APNsNotificationRejectedError'
  }
}

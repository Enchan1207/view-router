import { LibError } from '@view-router/foundation/errors/lib'

export class NotificationPublishError extends LibError {
  public readonly code = 'lib.notification.publish_failed'

  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'NotificationPublishError'
  }
}

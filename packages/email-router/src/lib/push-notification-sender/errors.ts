import { LibError } from 'src/lib/errors/lib'

export class NotificationSendError extends LibError {
  public readonly code = 'lib.push_notification.send'

  public readonly status: number | undefined
  public readonly reason: string | undefined
  public readonly apnsId: string | undefined

  public constructor(
    message: string,
    options: ErrorOptions & {
      status?: number
      reason?: string
      apnsId?: string
    },
  ) {
    super(message, options)
    this.name = 'NotificationSendError'
    this.status = options.status
    this.reason = options.reason
    this.apnsId = options.apnsId
  }
}

import { LibError } from '@view-router/foundation/errors/lib'

export class EmailParseError extends LibError {
  public readonly code: `lib.email.${string}` = 'lib.email.parse'

  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'EmailParseError'
  }
}

export class EmailAuthenticationError extends EmailParseError {
  public override readonly code = 'lib.email.authentication'

  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'EmailAuthenticationError'
  }
}

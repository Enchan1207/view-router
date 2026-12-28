import { LibError } from 'src/lib/errors/lib'

export class EmailParseError extends LibError {
  public readonly code = 'lib.email.parse'

  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'EmailParseError'
  }
}

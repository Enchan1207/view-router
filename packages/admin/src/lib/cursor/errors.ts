import { LibError } from '../errors/lib'

export class CursorEncodeError extends LibError {
  public readonly code = 'lib.cursor.encode_failed'

  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'CursorEncodeError'
  }
}

export class CursorDecodeError extends LibError {
  public readonly code = 'lib.cursor.decode_failed'

  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'CursorDecodeError'
  }
}

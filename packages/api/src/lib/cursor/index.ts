import { Result } from '@view-router/foundation/result'
import * as v from 'valibot'

import { CursorDecodeError, CursorEncodeError } from './errors'

export const createCursorCodec = <Schema extends v.GenericSchema>(
  schema: Schema,
) => {
  const decode = (
    input: unknown,
  ): Result.Result<v.InferOutput<Schema> | undefined, CursorDecodeError> => {
    try {
      if (typeof input !== 'string' || input.length === 0) {
        return Result.succeed(undefined)
      }

      const bytes = Uint8Array.from(
        atob(input),
        (char) => char.codePointAt(0) ?? 0,
      )
      const json = new TextDecoder('utf-8', {
        fatal: true,
        ignoreBOM: true,
      }).decode(bytes)

      const value: unknown = JSON.parse(json)

      return Result.succeed(v.parse(schema, value))
    } catch (error: unknown) {
      const wrapped =
        error instanceof CursorDecodeError
          ? error
          : new CursorDecodeError('カーソルをデコードできません', {
              cause: error,
            })

      return Result.fail(wrapped)
    }
  }

  const encode = (cursor: v.InferInput<Schema> | null): string | null => {
    if (cursor === null) {
      return null
    }

    try {
      const value = v.parse(schema, cursor)
      const json = JSON.stringify(value)

      const bytes = new TextEncoder().encode(json)
      const encoded = btoa(
        Array.from(bytes, (byte) => String.fromCodePoint(byte)).join(''),
      )

      return encoded
    } catch (error: unknown) {
      const wrapped =
        error instanceof CursorEncodeError
          ? error
          : new CursorEncodeError('カーソルをエンコードできません', {
              cause: error,
            })

      throw wrapped
    }
  }

  return { encode, decode }
}

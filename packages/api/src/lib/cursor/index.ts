import * as v from 'valibot'

/** JSONとBase64を使い、同じschemaでカーソルの入出力を検証する */
export const createCursorCodec = <Schema extends v.GenericSchema>(
  valueSchema: Schema,
) => {
  const schema = v.pipe(
    v.string(),
    v.rawTransform(({ dataset, addIssue, NEVER }): unknown => {
      try {
        const bytes = Uint8Array.from(
          atob(dataset.value),
          (char) => char.codePointAt(0) ?? 0,
        )
        const json = new TextDecoder('utf-8', {
          fatal: true,
          ignoreBOM: true,
        }).decode(bytes)
        return JSON.parse(json) as unknown
      } catch {
        addIssue({ message: 'カーソルが不正です' })
        return NEVER
      }
    }),
    valueSchema,
  )

  function encode(cursor: null): null
  function encode(cursor: v.InferInput<Schema>): string
  function encode(cursor: v.InferInput<Schema> | null): string | null
  function encode(cursor: v.InferInput<Schema> | null): string | null {
    if (cursor === null) {
      return null
    }
    const value = v.parse(valueSchema, cursor)
    const json: unknown = JSON.stringify(value)
    if (typeof json !== 'string') {
      throw new TypeError('カーソルをJSONに変換できません')
    }
    const bytes = new TextEncoder().encode(json)
    return btoa(
      Array.from(bytes, (byte) => String.fromCodePoint(byte)).join(''),
    )
  }

  return { encode, schema }
}

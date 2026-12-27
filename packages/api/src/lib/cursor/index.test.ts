import * as v from 'valibot'
import { describe, expect, test } from 'vitest'

import { createCursorCodec } from './index'

describe('createCursorCodec', () => {
  const codec = createCursorCodec(
    v.object({ id: v.string(), usedAt: v.number() }),
  )

  test('既存のJSONとBase64形式でエンコードする', () => {
    expect(codec.encode({ id: 'abc', usedAt: 123 })).toBe(
      btoa('{"id":"abc","usedAt":123}'),
    )
  })

  test('既存のカーソル文字列をデコードする', () => {
    expect(v.parse(codec.schema, btoa('{"id":"abc","usedAt":123}'))).toEqual({
      id: 'abc',
      usedAt: 123,
    })
  })

  test('Unicodeを含むカーソルを往復変換できる', () => {
    const cursor = { id: '店舗🍵', usedAt: 123 }
    expect(v.parse(codec.schema, codec.encode(cursor))).toEqual(cursor)
  })

  test('ページ終端のnullを維持する', () => {
    expect(codec.encode(null)).toBeNull()
  })

  test('schemaに合わない出力カーソルを拒否する', () => {
    const positiveCodec = createCursorCodec(
      v.object({ offset: v.pipe(v.number(), v.minValue(0)) }),
    )
    expect(() => positiveCodec.encode({ offset: -1 })).toThrow(v.ValiError)
  })

  test.each([
    'invalid!',
    btoa('not json'),
    btoa('{"id":"abc"}'),
    btoa('{"id":"abc","usedAt":"123"}'),
    btoa('null'),
    btoa(String.fromCodePoint(255)),
    123,
  ])('不正な入力 %j を拒否する', (input) => {
    expect(v.safeParse(codec.schema, input).success).toBe(false)
  })

  test('nullableなschemaでも壊れたBase64を受理しない', () => {
    const nullableCodec = createCursorCodec(v.nullable(v.string()))
    expect(v.safeParse(nullableCodec.schema, 'invalid!').success).toBe(false)
  })
})

import { Result } from '@view-router/foundation/result'
import * as v from 'valibot'
import { assert, describe, expect, test } from 'vitest'

import { CursorDecodeError, CursorEncodeError } from './errors'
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
    const result = codec.decode(btoa('{"id":"abc","usedAt":123}'))
    assert(Result.isSuccess(result))

    expect(result.value).toStrictEqual({
      id: 'abc',
      usedAt: 123,
    })
  })

  test('unicodeを含むカーソルを往復変換できる', () => {
    const cursor = { id: '店舗🍵', usedAt: 123 }
    const encoded = codec.encode(cursor)
    const result = codec.decode(encoded)
    assert(Result.isSuccess(result))

    expect(result.value).toStrictEqual(cursor)
  })

  test('ページ終端のnullを維持する', () => {
    expect(codec.encode(null)).toBeNull()
  })

  test('schemaに合わない出力カーソルを拒否する', () => {
    const positiveCodec = createCursorCodec(
      v.object({ offset: v.pipe(v.number(), v.minValue(0)) }),
    )

    expect(() => positiveCodec.encode({ offset: -1 })).toThrow(
      CursorEncodeError,
    )
  })

  test.each([
    'invalid!',
    btoa('not json'),
    btoa('{"id":"abc"}'),
    btoa('{"id":"abc","usedAt":"123"}'),
    btoa('null'),
    btoa(String.fromCodePoint(255)),
  ])('不正な入力 %j を拒否する', (input) => {
    const result = codec.decode(input)
    assert(Result.isFailure(result))

    expect(result.error).toBeInstanceOf(CursorDecodeError)
  })

  test.each([undefined, null, '', 123, {}, []])(
    '未指定または文字列以外の入力 %j はundefinedを返す',
    (input) => {
      const result = codec.decode(input)
      assert(Result.isSuccess(result))

      expect(result.value).toBeUndefined()
    },
  )

  test('nullableなschemaでも壊れたBase64を受理しない', () => {
    const nullableCodec = createCursorCodec(v.nullable(v.string()))
    const result = nullableCodec.decode('invalid!')
    assert(Result.isFailure(result))

    expect(result.error).toBeInstanceOf(CursorDecodeError)
  })
})

import { assert, describe, expect, test } from 'vitest'

import { fromIsoDateString, InvalidDateError } from './date'
import { Result } from './result'

describe('fromIsoDateString', () => {
  describe('正常な日付', () => {
    test.each([
      ['Asia/Tokyo', '2026-12-01T15:00:00.000Z'],
      ['UTC', '2026-12-02T00:00:00.000Z'],
      ['America/New_York', '2026-12-02T05:00:00.000Z'],
    ])('%s の午前0時として解釈する', (timeZone, expected) => {
      const result = fromIsoDateString('2026-12-02', timeZone)
      assert(Result.isSuccess(result))

      expect(result.value.toISOString()).toBe(expected)
    })

    test('うるう年の2月29日を受け付ける', () => {
      const result = fromIsoDateString('2024-02-29', 'Asia/Tokyo')
      assert(Result.isSuccess(result))

      expect(result.value.toISOString()).toBe('2024-02-28T15:00:00.000Z')
    })

    test('夏時間のオフセットを反映する', () => {
      const result = fromIsoDateString('2026-07-01', 'America/New_York')
      assert(Result.isSuccess(result))

      expect(result.value.toISOString()).toBe('2026-07-01T04:00:00.000Z')
    })

    test('翌日の検索境界をTimestampで取得できる', () => {
      const result = fromIsoDateString('2026-12-31', 'Asia/Tokyo')
      assert(Result.isSuccess(result))

      expect(result.value.add(1, 'day').timestamp()).toBe(1798729200000)
    })
  })

  describe('不正な入力', () => {
    test.each([
      '',
      '2026-2-02',
      '2026-12-2',
      '2026-12-02T00:00:00Z',
      '2026-02-29',
      '2026-02-30',
      '2026-04-31',
      '2026-00-01',
      '2026-13-01',
      '2026-12-00',
      '2026-12-32',
    ])('%s を拒否する', (value) => {
      const result = fromIsoDateString(value, 'Asia/Tokyo')
      assert(Result.isFailure(result))

      expect(result.error).toBeInstanceOf(InvalidDateError)
    })

    test('不正なタイムゾーンを拒否する', () => {
      const result = fromIsoDateString('2026-12-02', 'Invalid/Zone')
      assert(Result.isFailure(result))

      expect(result.error).toBeInstanceOf(InvalidDateError)
    })
  })
})

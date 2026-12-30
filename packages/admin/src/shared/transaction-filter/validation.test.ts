import { describe, expect, test } from 'vitest'

import { isDateRangeInvalid } from './validation'

describe('取引履歴の検索期間', () => {
  test.each([
    ['2026-12-01', '2026-12-02', false],
    ['2026-12-02', '2026-12-02', false],
    ['2026-12-02', '2026-12-01', true],
    ['2026-12-02', '', false],
    ['', '2026-12-01', false],
    ['', '', false],
  ])(
    '開始日 %s、終了日 %s の不正判定が %s になること',
    (from, to, expected) => {
      expect(isDateRangeInvalid(from, to)).toBe(expected)
    },
  )
})

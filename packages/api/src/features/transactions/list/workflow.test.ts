import { dayjs, InvalidDateError } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import { assert, beforeAll, describe, expect, test } from 'vitest'

import { ValidationError } from './errors'
import { createListTransactionsWorkflow } from './workflow'

type WorkflowResult = Awaited<
  ReturnType<ReturnType<typeof createListTransactionsWorkflow>>
>

describe.each([
  { from: '2026-12-02', to: '2026-12-01' },
  { from: '2026-02-29', to: undefined },
  { from: undefined, to: '2026-04-31' },
])('不正な検索期間 $from / $to', (input) => {
  let actual: WorkflowResult
  let called = false

  beforeAll(async () => {
    actual = await createListTransactionsWorkflow({
      list: () => {
        called = true
        return Promise.resolve([])
      },
    })({ input: { ...input, limit: 20 } })
  })

  test('validationErrorを返す', () => {
    assert(Result.isFailure(actual))

    expect(actual.error).toBeInstanceOf(ValidationError)
  })

  test('取得処理を呼び出さない', () => {
    expect(called).toBe(false)
  })
})

describe.each([
  { from: '2026-02-29', to: undefined },
  { from: undefined, to: '2026-04-31' },
])('日付変換に失敗する検索期間 $from / $to', (input) => {
  let actual: WorkflowResult

  beforeAll(async () => {
    actual = await createListTransactionsWorkflow({
      list: () => Promise.resolve([]),
    })({ input: { ...input, limit: 20 } })
  })

  test('日付変換の失敗原因を保持する', () => {
    assert(Result.isFailure(actual))

    expect(actual.error.cause).toBeInstanceOf(InvalidDateError)
  })
})

describe('jSTの日付による検索境界', () => {
  type Query = Parameters<
    Parameters<typeof createListTransactionsWorkflow>[0]['list']
  >[0]
  let actual: Query | undefined
  const list = (query: Query) => {
    actual = query
    return Promise.resolve([])
  }

  beforeAll(async () => {
    await createListTransactionsWorkflow({ list })({
      input: { from: '2026-12-31', to: '2026-12-31', limit: 20 },
    })
  })

  test('開始日の午前0時以上、終了日の翌日午前0時未満で取得する', () => {
    expect(actual).toStrictEqual({
      from: dayjs('2026-12-30T15:00:00Z').timestamp(),
      until: dayjs('2026-12-31T15:00:00Z').timestamp(),
      limit: 21,
      cursor: undefined,
    })
  })
})

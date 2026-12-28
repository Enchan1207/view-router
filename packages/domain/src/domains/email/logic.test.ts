import { dayjs } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import { assert, describe, expect, test } from 'vitest'

import { TransactionExtractionError } from './errors'
import { createTransactionFromEmail } from './logic'

describe('createTransactionFromEmail', () => {
  const now = dayjs.utc('2026-12-28T05:00:00Z').timestamp()
  const body = [
    'ご利用日時：2026/12/28 12:34',
    'ご利用金額：1,234円',
    'ご利用先：テスト店舗',
  ].join('\n')

  test.each(['\n', '\r\n'])(
    '改行コード %j の本文から取引を生成する',
    (newline) => {
      const actual = createTransactionFromEmail(now)({
        from: 'notice@example.com',
        subject: 'ご利用通知',
        body: body.replaceAll('\n', newline),
      })
      assert(Result.isSuccess(actual))

      expect(actual.value).toStrictEqual({
        id: expect.any(String),
        usedAt: dayjs.utc('2026-12-28T03:34:00Z').timestamp(),
        amount: 1234,
        merchantName: 'テスト店舗',
        createdAt: now,
      })
    },
  )

  test.each([
    {
      name: '利用日時がない',
      body: body.replace('ご利用日時：2026/12/28 12:34\n', ''),
    },
    {
      name: '利用金額がない',
      body: body.replace('ご利用金額：1,234円\n', ''),
    },
    {
      name: '利用先がない',
      body: body.replace('ご利用先：テスト店舗', ''),
    },
    {
      name: '利用先が空白だけ',
      body: body.replace('テスト店舗', '   '),
    },
    {
      name: '利用日時が存在しない日付',
      body: body.replace('2026/12/28', '2026/02/30'),
    },
    {
      name: '利用金額が安全な整数の範囲外',
      body: body.replace('1,234', '9007199254740992'),
    },
  ])('$name', ({ body: invalidBody }) => {
    const actual = createTransactionFromEmail(now)({
      from: 'notice@example.com',
      subject: 'ご利用通知',
      body: invalidBody,
    })
    assert(Result.isFailure(actual))

    expect(actual.error).toBeInstanceOf(TransactionExtractionError)
  })
})

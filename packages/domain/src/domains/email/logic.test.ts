import { dayjs } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import { assert, describe, expect, test } from 'vitest'

import {
  EmailSenderNotAllowedError,
  TransactionExtractionError,
} from './errors'
import { createTransactionFromEmail } from './logic'

describe('createTransactionFromEmail', () => {
  const now = dayjs.utc('2026-12-28T05:00:00Z').timestamp()
  const body = [
    'ご利用カード \u00A0：テストカード',
    '',
    '・ 利用者 \u3000\u3000：本人会員',
    '・ 利用日時 \u3000：2026/12/28 12:34:56',
    '・ 利用種別 \u3000：店舗',
    '・ 利用金額 \u3000：1,234円',
    '・ 利用加盟店 ：テスト店舗',
  ].join('\n')

  test.each(['\n', '\r\n'])(
    '改行コード %j の本文から取引を生成する',
    (newline) => {
      const actual = createTransactionFromEmail(now)({
        from: 'viewcard@mail.viewsnet.jp',
        subject: 'ご利用通知',
        body: body.replaceAll('\n', newline),
      })
      assert(Result.isSuccess(actual))

      expect(actual.value).toStrictEqual({
        id: expect.any(String),
        usedAt: dayjs.utc('2026-12-28T03:34:56Z').timestamp(),
        amount: 1234,
        merchantName: 'テスト店舗',
        createdAt: now,
      })
    },
  )

  test.each([
    'other@mail.viewsnet.jp',
    'viewcard@example.com',
    'viewcard@mail.viewsnet.jp.example.com',
    'viewcard+test@mail.viewsnet.jp',
    'viewcard@mail.viewsnet.jp ',
  ])('許可されていない送信元 %j を拒否する', (from) => {
    const actual = createTransactionFromEmail(now)({
      from,
      subject: 'ご利用通知',
      body,
    })
    assert(Result.isFailure(actual))

    expect(actual.error).toBeInstanceOf(EmailSenderNotAllowedError)
  })

  test.each([
    {
      name: '利用日時がない',
      body: body.replace('・ 利用日時 \u3000：2026/12/28 12:34:56\n', ''),
    },
    {
      name: '利用金額がない',
      body: body.replace('・ 利用金額 \u3000：1,234円\n', ''),
    },
    {
      name: '利用先がない',
      body: body.replace('・ 利用加盟店 ：テスト店舗', ''),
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
      name: '利用日時の秒が不正',
      body: body.replace('12:34:56', '12:34:60'),
    },
    {
      name: '利用金額が安全な整数の範囲外',
      body: body.replace('1,234', '9007199254740992'),
    },
  ])('$name', ({ body: invalidBody }) => {
    const actual = createTransactionFromEmail(now)({
      from: 'viewcard@mail.viewsnet.jp',
      subject: 'ご利用通知',
      body: invalidBody,
    })
    assert(Result.isFailure(actual))

    expect(actual.error).toBeInstanceOf(TransactionExtractionError)
  })
})

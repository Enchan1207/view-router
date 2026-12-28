import { Result } from '@view-router/foundation/result'
import type { Header } from 'postal-mime'
import { assert, describe, expect, test } from 'vitest'

import { verifyEmailAuthentication } from './authentication'
import { EmailAuthenticationError } from './errors'

describe('verifyEmailAuthentication', () => {
  test.each([
    ['mx.cloudflare.net; dmarc=pass'],
    ['mx.cloudflare.net 1; dmarc/1=pass header.from=mail.viewsnet.jp'],
    ['mx.cloudflare.net (nested (comment)); dmarc=pass (policy)'],
    [
      'mx.cloudflare.net; dkim=pass header.d=example.com; dkim=fail; dmarc=pass',
    ],
    ['mx.cloudflare.net; dmarc=pass reason="value; with semicolon"'],
    ['mx.cloudflare.net; dmarc=pass', 'other.example; dmarc=fail'],
  ])('先頭の Cloudflare 認証結果を受け入れる: %j', (...values) => {
    const headers: Header[] = values.map((value) => ({
      key: 'authentication-results',
      originalKey: 'Authentication-Results',
      value,
    }))

    expect(verifyEmailAuthentication(headers)).toStrictEqual(
      Result.succeed(undefined),
    )
  })

  test.each([
    { name: '認証ヘッダがない', values: [] },
    { name: '解析できない', values: ['invalid'] },
    { name: '異なるサーバー', values: ['other.example; dmarc=pass'] },
    {
      name: '許可した識別子のサブドメイン',
      values: ['other.mx.cloudflare.net; dmarc=pass'],
    },
    { name: 'DMARC 不合格', values: ['mx.cloudflare.net; dmarc=fail'] },
    { name: 'DMARC 結果なし', values: ['mx.cloudflare.net; spf=pass'] },
    {
      name: '後続に Cloudflare の結果がある',
      values: ['other.example; dmarc=pass', 'mx.cloudflare.net; dmarc=pass'],
    },
    {
      name: '後続に DMARC 合格がある',
      values: [
        'mx.cloudflare.net; dmarc=fail',
        'mx.cloudflare.net; dmarc=pass',
      ],
    },
    {
      name: 'コメント内だけに DMARC 合格がある',
      values: ['mx.cloudflare.net; spf=pass (comment; dmarc=pass)'],
    },
    {
      name: '引用文字列内だけに DMARC 合格がある',
      values: ['mx.cloudflare.net; spf=pass reason="comment; dmarc=pass"'],
    },
  ])('$name', ({ values }) => {
    const headers: Header[] = values.map((value) => ({
      key: 'authentication-results',
      originalKey: 'Authentication-Results',
      value,
    }))

    const actual = verifyEmailAuthentication(headers)
    assert(Result.isFailure(actual))

    expect(actual.error).toBeInstanceOf(EmailAuthenticationError)
  })

  test('既知の認証エラーは二重に包まず返す', () => {
    const error = new EmailAuthenticationError('既知の認証エラー')
    const actual = verifyEmailAuthentication([
      {
        key: 'authentication-results',
        originalKey: 'Authentication-Results',
        get value(): string {
          throw error
        },
      },
    ])
    assert(Result.isFailure(actual))

    expect(actual.error).toBe(error)
  })

  describe('予期せぬ例外', () => {
    const error = new Error('予期せぬ例外')
    const actual = verifyEmailAuthentication([
      {
        key: 'authentication-results',
        originalKey: 'Authentication-Results',
        get value(): string {
          throw error
        },
      },
    ])

    test('認証エラーに包んで返す', () => {
      assert(Result.isFailure(actual))

      expect(actual.error).toBeInstanceOf(EmailAuthenticationError)
    })

    test('元の例外を原因として保持する', () => {
      assert(Result.isFailure(actual))

      expect(actual.error.cause).toBe(error)
    })
  })
})

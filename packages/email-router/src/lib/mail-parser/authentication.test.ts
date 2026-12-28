import type { Header } from 'postal-mime'
import { describe, expect, test } from 'vitest'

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

    expect(() => {
      verifyEmailAuthentication(headers)
    }).not.toThrow()
  })

  test.each([
    { name: '認証ヘッダがない', values: [] },
    { name: '解析できない', values: ['invalid'] },
    { name: '異なるサーバー', values: ['other.example; dmarc=pass'] },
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
    {
      name: '閉じていないコメント',
      values: ['mx.cloudflare.net; dmarc=pass (comment'],
    },
    {
      name: '閉じていない引用文字列',
      values: ['mx.cloudflare.net; dmarc=pass reason="comment'],
    },
    {
      name: '重複する DMARC 結果',
      values: ['mx.cloudflare.net; dmarc=pass; dmarc=fail'],
    },
    {
      name: '認証結果の後ろに不正な文字列がある',
      values: ['mx.cloudflare.net; dmarc=pass invalid'],
    },
    { name: '対応外のバージョン', values: ['mx.cloudflare.net; dmarc/2=pass'] },
  ])('$name', ({ values }) => {
    const headers: Header[] = values.map((value) => ({
      key: 'authentication-results',
      originalKey: 'Authentication-Results',
      value,
    }))

    expect(() => {
      verifyEmailAuthentication(headers)
    }).toThrow(EmailAuthenticationError)
  })
})

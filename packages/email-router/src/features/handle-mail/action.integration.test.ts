import { LibError } from 'src/lib/errors/lib'
import { beforeAll, describe, expect, test } from 'vitest'

import { createEmailHandler } from './action'

describe('createEmailHandler', () => {
  describe('テキストメール', () => {
    const fixture = [
      'From: Card Service <notice@example.com>',
      'To: user@example.com',
      'Subject: Card transaction',
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=utf-8',
      '',
      '利用金額: 1,000円',
    ].join('\r\n')
    const infoCalls: unknown[][] = []
    const errorCalls: unknown[][] = []

    beforeAll(async () => {
      const handleEmail = createEmailHandler({
        debug: () => undefined,
        info: (...args) => {
          infoCalls.push(args)
        },
        warn: () => undefined,
        error: (...args) => {
          errorCalls.push(args)
        },
      })
      const raw = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(fixture))
          controller.close()
        },
      })
      await handleEmail(raw)
    })

    test('送信元・件名・本文を解析して記録する', () => {
      expect(infoCalls).toStrictEqual([
        [
          'メールを解析しました',
          {
            from: 'notice@example.com',
            subject: 'Card transaction',
            body: '利用金額: 1,000円\n',
          },
        ],
      ])
    })

    test('エラーを記録しない', () => {
      expect(errorCalls).toStrictEqual([])
    })
  })

  describe('エンコードされた MIME メール', () => {
    const fixture = [
      'From: Card Service <notice@example.com>',
      'To: user@example.com',
      'Subject: =?UTF-8?B?44GU5Yip55So6YCa55+l?=',
      'MIME-Version: 1.0',
      'Content-Type: multipart/alternative; boundary="mail-boundary"',
      '',
      '--mail-boundary',
      'Content-Type: text/plain; charset=utf-8',
      'Content-Transfer-Encoding: base64',
      '',
      '44OG44K544OI',
      '--mail-boundary',
      'Content-Type: text/html; charset=utf-8',
      '',
      '<p>HTML body</p>',
      '--mail-boundary--',
    ].join('\r\n')
    const infoCalls: unknown[][] = []

    beforeAll(async () => {
      const handleEmail = createEmailHandler({
        debug: () => undefined,
        info: (...args) => {
          infoCalls.push(args)
        },
        warn: () => undefined,
        error: () => undefined,
      })
      const raw = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(fixture))
          controller.close()
        },
      })
      await handleEmail(raw)
    })

    test('件名と本文をデコードしテキストパートを記録する', () => {
      expect(infoCalls).toStrictEqual([
        [
          'メールを解析しました',
          {
            from: 'notice@example.com',
            subject: 'ご利用通知',
            body: 'テスト',
          },
        ],
      ])
    })
  })

  describe.each([
    {
      name: '送信元がない',
      fixture: [
        'Subject: Card transaction',
        'Content-Type: text/plain; charset=utf-8',
        '',
        'Transaction body',
      ].join('\r\n'),
    },
    {
      name: '件名がない',
      fixture: [
        'From: notice@example.com',
        'Content-Type: text/plain; charset=utf-8',
        '',
        'Transaction body',
      ].join('\r\n'),
    },
    {
      name: '本文がない',
      fixture: [
        'From: notice@example.com',
        'Subject: Card transaction',
        'Content-Type: text/plain; charset=utf-8',
        '',
        '',
      ].join('\r\n'),
    },
  ])('$name', ({ fixture }) => {
    const infoCalls: unknown[][] = []
    const errorCalls: unknown[][] = []

    beforeAll(async () => {
      const handleEmail = createEmailHandler({
        debug: () => undefined,
        info: (...args) => {
          infoCalls.push(args)
        },
        warn: () => undefined,
        error: (...args) => {
          errorCalls.push(args)
        },
      })
      const raw = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(fixture))
          controller.close()
        },
      })
      await handleEmail(raw)
    })

    test('解析エラーを記録する', () => {
      expect(errorCalls).toStrictEqual([
        ['メールの解析中にエラーが発生しました', expect.any(LibError)],
      ])
    })

    test('解析成功を記録しない', () => {
      expect(infoCalls).toStrictEqual([])
    })
  })

  describe('ストリームの読み取りに失敗する', () => {
    const failure = new Error('Stream read failed')
    const raw = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.error(failure)
      },
    })
    const errorCalls: unknown[][] = []

    beforeAll(async () => {
      const handleEmail = createEmailHandler({
        debug: () => undefined,
        info: () => undefined,
        warn: () => undefined,
        error: (...args) => {
          errorCalls.push(args)
        },
      })
      await handleEmail(raw)
    })

    test('読み取りエラーを記録する', () => {
      expect(errorCalls).toStrictEqual([
        ['メールの解析中にエラーが発生しました', failure],
      ])
    })
  })
})

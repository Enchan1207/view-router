import type { ParsedEmail } from '@view-router/domain/email'
import { Result } from '@view-router/foundation/result'
import PostalMime from 'postal-mime'

import { verifyEmailAuthentication } from './authentication'
import { EmailParseError } from './errors'

export type MailParser = (
  raw: ReadableStream<Uint8Array>,
) => Result.ResultAsync<ParsedEmail, EmailParseError>

export const parseEmail: MailParser = Result.fn({
  try: async (raw: ReadableStream<Uint8Array>) => {
    const parsed = await PostalMime.parse(raw)

    const authentication = verifyEmailAuthentication(parsed.headers)

    if (Result.isFailure(authentication)) {
      throw authentication.error
    }

    const from = parsed.from?.address
    if (from === undefined) {
      throw new EmailParseError('送信元アドレス(From)を取得できません')
    }

    const subject = parsed.subject
    if (subject === undefined) {
      throw new EmailParseError('件名(Subject)を取得できません')
    }

    const body = parsed.text
    if (body === undefined || body.length === 0) {
      throw new EmailParseError('本文(Body)を取得できません')
    }

    return {
      from,
      subject,
      body,
    }
  },
  catch: (error: unknown) =>
    error instanceof EmailParseError
      ? error
      : new EmailParseError('メール解析中に不明なエラーが発生しました', {
          cause: error,
        }),
})

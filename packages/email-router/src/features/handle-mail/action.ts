import type { Logger } from '@view-router/foundation/logger'
import PostalMime from 'postal-mime'
import { LibError } from 'src/lib/errors/lib'

class EmailParseError extends LibError {
  public readonly code = 'lib.email.parse'

  public constructor(message: string) {
    super(message)
    this.name = 'EmailParseError'
  }
}

export const createEmailHandler =
  (logger: Logger) =>
  async (raw: ReadableStream<Uint8Array>): Promise<void> => {
    try {
      const parsed = await PostalMime.parse(raw)

      const from = parsed.from?.address
      if (from === undefined) {
        throw new EmailParseError('メールの送信元アドレスを取得できません')
      }

      const subject = parsed.subject
      if (subject === undefined) {
        throw new EmailParseError('メールの件名を取得できません')
      }

      const bodyText = parsed.text
      if (bodyText === undefined || bodyText.length === 0) {
        throw new EmailParseError('メールの本文を取得できません')
      }

      logger.info('メールを解析しました', {
        from,
        subject,
        body: bodyText,
      })
    } catch (error: unknown) {
      logger.error('メールの解析中にエラーが発生しました', error)
    }
  }

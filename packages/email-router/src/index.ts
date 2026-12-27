// oxlint-disable no-console
import PostalMime from 'postal-mime'

// oxlint-disable-next-line no-restricted-globals -- メール解析時のエラー
class EmailParseError extends Error {
  public override name = 'EmailParseError'
}

// oxlint-disable-next-line import/no-anonymous-default-export -- it is Cloudflare Workers entrypoint
export default {
  async email(message, env, _ctx): Promise<void> {
    try {
      const parsed = await PostalMime.parse(message.raw)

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

      console.log({
        level: 'info',
        from,
        subject,
        body: bodyText,
      })
    } catch (error: unknown) {
      console.log({
        level: 'error',
        error,
      })
    } finally {
      await message.forward(env.FORWARD_TO)
    }
  },
} satisfies ExportedHandler<Cloudflare.Env>

import { createEmailHandler } from 'src/features/handle-mail/action'
import { createConsoleLogger } from 'src/lib/logger'

const logger = createConsoleLogger(
  import.meta.env.DEV
    ? { lowestLevel: 'debug', format: 'text' }
    : { lowestLevel: 'info', format: 'structured' },
)

// oxlint-disable-next-line import/no-anonymous-default-export -- it is Cloudflare Workers entrypoint
export default {
  async email(message, env, _ctx): Promise<void> {
    try {
      const handleEmail = createEmailHandler({
        logger,
        db: env.D1,
        apnsConfig: {
          teamId: env.APNS_TEAM_ID,
          keyId: env.APNS_KEY_ID,
          privateKey: env.APNS_PRIVATE_KEY,
          topic: env.APNS_TOPIC,
          environment: env.APNS_ENVIRONMENT,
        },
      })
      await handleEmail(message.raw)
    } catch (error: unknown) {
      logger.error(
        'メールハンドラの処理中に予期せぬ例外がthrowされました',
        error,
      )
    } finally {
      await message.forward(env.FORWARD_TO)
    }
  },
} satisfies ExportedHandler<Cloudflare.Env>

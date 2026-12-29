import { createNotificationHandler } from 'src/features/notify-transaction/action'
import { createConsoleLogger } from 'src/lib/logger'

const logger = createConsoleLogger(
  import.meta.env.DEV
    ? { lowestLevel: 'debug', format: 'text' }
    : { lowestLevel: 'info', format: 'structured' },
)

const worker = {
  async queue(batch, env): Promise<void> {
    const handleNotification = createNotificationHandler({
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
    await Promise.all(
      batch.messages.map(async (message) => {
        const outcome = await handleNotification(message.body)
        if (outcome === 'retry') {
          logger.warn('通知の送信に失敗しました。リトライします', {
            messageId: message.id,
            attempts: message.attempts,
          })

          message.retry()
        } else {
          message.ack()
        }
      }),
    )
  },
} satisfies ExportedHandler<Cloudflare.Env>

export default worker

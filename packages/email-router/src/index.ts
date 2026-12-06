// oxlint-disable-next-line import/no-anonymous-default-export -- it is Cloudflare Workers entrypoint
export default {
  async email(message, env, _ctx): Promise<void> {
    // NOTE: cf. https://developers.cloudflare.com/email-service/examples/email-routing/email-storage/

    const rawBuffer = await new Response(message.raw).arrayBuffer()
    const rawContent = new TextDecoder().decode(rawBuffer)

    const emailData = {
      from: message.from,
      to: message.to,
      subject: message.headers.get('subject'),
      timestamp: new Date().toISOString(),
      size: message.rawSize,
      rawContent,
      processed: false,
    }

    // oxlint-disable-next-line no-console -- おいおいLogTapeを入れるかもしれないが
    console.log(emailData)

    await message.forward(env.FORWARD_TO)
  },
} satisfies ExportedHandler<Cloudflare.Env>

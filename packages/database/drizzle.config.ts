import type { Config as DrizzleKitConfig } from 'drizzle-kit'
import { defineConfig } from 'drizzle-kit'
import { match } from 'ts-pattern'

const baseConfig: DrizzleKitConfig = {
  dialect: 'sqlite',
  out: './drizzle',
  schema: ['./schemas/*.ts'],
}

const modeRaw = process.env['MODE']
const config = match(modeRaw)
  .returnType<DrizzleKitConfig>()
  .with('local', () => ({
    ...baseConfig,
  }))
  .with('prod', () => ({
    ...baseConfig,
    driver: 'd1-http',
    dbCredentials: {
      accountId: '',
      databaseId: '',
      token: '',
    },
  }))
  .otherwise((mode) => {
    throw new Error('有効なモード識別子が指定されていません', {
      cause: { mode },
    })
  })

export default defineConfig(config)

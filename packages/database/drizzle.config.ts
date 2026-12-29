import crypto from 'node:crypto'
import * as fs from 'node:fs'
import path from 'node:path'
import { styleText } from 'node:util'

import type { Config as DrizzleKitConfig } from 'drizzle-kit'
import { defineConfig } from 'drizzle-kit'
import { match } from 'ts-pattern'

// NOTE: drizzle-kitを実行するシェルの環境変数ENVに環境を設定する
const envRaw = process.env['ENV']

const baseConfig: DrizzleKitConfig = {
  dialect: 'sqlite',
  out: './migrations',
  schema: ['./src/schema/tables/*.ts'],
}

/**
 * ローカルD1に対応するSQLiteファイル名を算出する
 * @see https://github.com/cloudflare/workers-sdk/blame/f550b62fd4fdd60c2600390754631d713140afd3/packages/miniflare/src/plugins/shared/index.ts#L266
 * @param databaseId データベースID
 * @returns データベースのファイル名
 * @description wranglerの内部算出ロジックを利用しています。
 */
const buildDatabaseFileName = (databaseId: string) => {
  const key = crypto
    .createHash('sha256')
    .update('miniflare-D1DatabaseObject')
    .digest()

  const nameHmac = crypto
    .createHmac('sha256', key)
    .update(databaseId)
    .digest()
    .subarray(0, 16)

  const hmac = crypto
    .createHmac('sha256', key)
    .update(nameHmac)
    .digest()
    .subarray(0, 16)

  return Buffer.concat([nameHmac, hmac]).toString('hex')
}

const config = match(envRaw)
  .returnType<DrizzleKitConfig>()
  .with('local', (env) => {
    console.log(styleText(['cyanBright', 'bold'], `env: ${env}`))

    const localD1Dir = path.join(
      // oxlint-disable-next-line unicorn/prefer-module
      __dirname,
      './.wrangler/state/v3/d1/miniflare-D1DatabaseObject',
    )

    fs.mkdirSync(localD1Dir, { recursive: true })

    const localD1DatabaseName = buildDatabaseFileName(
      '00000000-0000-0000-0000-000000000000',
    )
    const localD1FilePath = path.join(
      localD1Dir,
      `${localD1DatabaseName}.sqlite`,
    )

    return {
      ...baseConfig,
      dbCredentials: {
        url: localD1FilePath,
      },
    }
  })
  .with('prod', (env) => {
    console.log(styleText(['redBright', 'bold'], `env: ${env}`))

    return {
      ...baseConfig,
      driver: 'd1-http',
      dbCredentials: {
        accountId: process.env['CLOUDFLARE_ACCOUNT_ID'],
        databaseId: process.env['CLOUDFLARE_D1_DATABASE_ID'],
        token: process.env['CLOUDFLARE_API_TOKEN'],
      },
    }
  })
  .otherwise((env) => {
    throw new Error('有効なモード識別子が指定されていません', {
      cause: { env },
    })
  })

export default defineConfig(config)

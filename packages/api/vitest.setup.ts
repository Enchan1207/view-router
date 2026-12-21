import { applyD1Migrations } from 'cloudflare:test'
import { env } from 'cloudflare:workers'
import { assert } from 'vitest'

assert(env.D1, 'ローカル環境のインテグレーションテストにD1が接続されていません')
await applyD1Migrations(env.D1, env.TEST_MIGRATIONS)

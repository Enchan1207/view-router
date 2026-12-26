import path from 'node:path'

import { dayjs } from '@view-router/foundation/date'
import { Command, InvalidArgumentError, Option } from 'commander'
import * as v from 'valibot'
import { $ } from 'zx'

type Environment = 'local' | 'prod'
type Execute = (environment: Environment, sql: string) => Promise<unknown>

const packageRoot = path.resolve(import.meta.dirname, '..')
const localState = path.resolve(packageRoot, '../database/.wrangler/state')

const UpdatedSchema = v.object({ code: v.string() })
const CurrentSchema = v.object({
  state: v.picklist(['pending', 'approved', 'consumed']),
  expired: v.picklist([0, 1]),
})
const ResultSchema = v.tuple([
  v.object({
    success: v.literal(true),
    results: v.array(UpdatedSchema),
  }),
  v.object({
    success: v.literal(true),
    results: v.array(CurrentSchema),
  }),
])

const parseCode = (value: string) => {
  if (!/^[0123456789ABCDEFGHJKMNPQRSTVWXYZ]{8}$/u.test(value)) {
    throw new InvalidArgumentError(
      '登録コードは指定された文字種の英数字8文字で指定してください',
    )
  }
  return value
}

const executeWrangler: Execute = (environment, sql) => {
  const target =
    environment === 'prod'
      ? ['--remote']
      : ['--local', '--persist-to', localState]

  return $({
    cwd: packageRoot,
    quiet: true,
  })`pnpm exec wrangler d1 execute D1 --env ${environment} ${target} --command ${sql} --json`.json<unknown>()
}

export const createApproveRegistrationCommand = (
  execute: Execute = executeWrangler,
) =>
  new Command()
    .name('registration:approve')
    .description('登録コードを指定してデバイス登録を承認します')
    .requiredOption(
      '--code <code>',
      'デバイスに表示された8文字の登録コード',
      parseCode,
    )
    .addOption(
      new Option('--env <environment>', '承認先の環境')
        .choices(['local', 'prod'])
        .default('local'),
    )
    .action(async (options: { code: string; env: Environment }) => {
      const now = dayjs().timestamp()

      const sql = `
        UPDATE device_registrations
        SET state = 'approved', updated_at = ${now}
        WHERE code = '${options.code}' AND state = 'pending' AND expires_at > ${now}
        RETURNING code;
        SELECT state, expires_at <= ${now} AS expired
        FROM device_registrations WHERE code = '${options.code}';
      `

      const [updated, current] = v.parse(
        ResultSchema,
        await execute(options.env, sql),
      )

      if (updated.results.length > 0) {
        process.stdout.write(
          `デバイス登録 ${options.code} を承認しました (${options.env})\n`,
        )
        return
      }

      const registration = current.results[0]
      if (registration === undefined) {
        throw new Error('登録コードが見つかりません')
      }
      if (registration.state === 'consumed') {
        throw new Error('デバイス登録は消費済みです')
      }
      if (registration.expired === 1) {
        throw new Error('デバイス登録は期限切れです')
      }
      if (registration.state === 'approved') {
        throw new Error('デバイス登録は承認済みです')
      }
      throw new Error('デバイス登録を承認できませんでした')
    })

if (import.meta.main) {
  try {
    await createApproveRegistrationCommand().parseAsync()
  } catch (error) {
    process.stderr.write(
      `${error instanceof Error ? error.message : String(error)}\n`,
    )
    process.exitCode = 1
  }
}

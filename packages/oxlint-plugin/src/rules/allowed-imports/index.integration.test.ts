import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { afterAll, beforeAll, describe, expect, test } from 'vitest'

const cases = [
  ['allowed', "void import('hono/jsx/dom')", 0],
  ['forbidden', "void import('node:fs')", 1],
  ['non-literal', 'void import(source)', 0],
] as const

describe('allowed-imports の動的 import', () => {
  let directory: string
  let diagnostics: { code: string; filename: string }[]

  beforeAll(() => {
    directory = mkdtempSync(path.join(os.tmpdir(), 'allowed-imports-'))
    const config = path.join(directory, '.oxlintrc.json')
    writeFileSync(
      config,
      JSON.stringify({
        categories: { correctness: 'off' },
        jsPlugins: [
          {
            name: 'view-router',
            specifier: path.resolve(import.meta.dirname, '../../index.ts'),
          },
        ],
        rules: {
          'view-router/allowed-imports': [
            'error',
            { packages: ['hono/jsx/dom'] },
          ],
        },
      }),
    )

    for (const [name, source] of cases) {
      writeFileSync(path.join(directory, `${name}.ts`), source)
    }

    const result = spawnSync(
      path.resolve(
        import.meta.dirname,
        '../../../../../node_modules/.bin/oxlint',
      ),
      ['--config', config, '--format', 'json', directory],
      { cwd: directory, encoding: 'utf8' },
    )
    if (result.error !== undefined) {
      throw result.error
    }
    if (result.status !== 1) {
      throw new Error(
        `Oxlint exited with ${result.status}: ${result.stderr}\n${result.stdout}`,
      )
    }

    const output = JSON.parse(result.stdout) as {
      diagnostics: typeof diagnostics
    }
    diagnostics = output.diagnostics
  })

  afterAll(() => {
    rmSync(directory, { recursive: true, force: true })
  })

  test.each(cases)('%s の違反件数を検証すること', (name, _source, count) => {
    expect(
      diagnostics
        .filter(
          (diagnostic) => path.basename(diagnostic.filename) === `${name}.ts`,
        )
        .map((diagnostic) => diagnostic.code),
    ).toStrictEqual(
      Array.from({ length: count }, () => 'view-router(allowed-imports)'),
    )
  })
})

import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { afterAll, beforeAll, describe, expect, test } from 'vitest'

const cases = [
  ['string-literal', "type Value = Device['id']", 1],
  ['union', "type Value = Device['id' | 'name']", 1],
  ['parenthesized', "type Value = Device[('id')]", 1],
  ['nested', "type Value = Device['items'][number]['id']", 2],
  ['number', 'type Value = Items[number]', 0],
  ['tuple', 'type Value = Tuple[0]', 0],
  ['generic', 'type Value<T, K extends keyof T> = T[K]', 0],
  [
    'generic-instantiation',
    "type Value<T, K extends keyof T> = T[K]; type Id = Value<{ id: string }, 'id'>",
    0,
  ],
  ['keyof', 'type Value<T> = T[keyof T]', 0],
  ['alias', "type Key = 'id'; type Value = Device[Key]", 0],
  ['expression', "const value = device['id']", 0],
] as const

describe('no-literal-property-access-types', () => {
  let directory: string
  let diagnostics: { code: string; filename: string }[]

  beforeAll(() => {
    directory = mkdtempSync(
      path.join(os.tmpdir(), 'no-literal-property-access-types-'),
    )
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
        rules: { 'view-router/no-literal-property-access-types': 'error' },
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
      Array.from(
        { length: count },
        () => 'view-router(no-literal-property-access-types)',
      ),
    )
  })
})

import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { afterAll, beforeAll, describe, expect, test } from 'vitest'

const cases = [
  ['merged-class', 'export class Value {}; export interface Value {}', 1],
  [
    'local-merged-class',
    'class Value {}; interface Value {}; export { Value }',
    1,
  ],
  [
    'same-name-type-and-function',
    'export type create = {}; export function create() {}; export type Input = {}; export type Extra = {}',
    1,
  ],
  ['declare-function', 'export declare function create(): void', 0],
  ['type-class', 'class Value {}; export type { Value }', 0],
  ['empty', '', 0],
  [
    'factory-and-types',
    'export type Input = {}; export interface Output {}; export const create = () => {}',
    0,
  ],
  [
    'local-types',
    'type Input = {}; interface Output {}; export { Input, Output }; export function create() {}',
    0,
  ],
  ['forward-export', 'export { create }; const create = () => {}', 0],
  [
    'alias',
    'const create = () => {}; const factory = create; export { factory }',
    0,
  ],
  ['default-function', 'export default function() {}', 0],
  ['default-arrow', 'const create = () => {}; export default create', 0],
  ['default-interface', 'export default interface Input {}', 0],
  ['wrapped-arrow', 'export const create = (() => {}) satisfies () => void', 0],
  [
    'overloads',
    'export function create(value: string): string; export function create(value: number): number; export function create(value: string | number) { return value }',
    0,
  ],
  [
    'nested-exports',
    'namespace Internal { export const value = 1 }; export function create() {}',
    0,
  ],
  [
    'two-functions',
    'export function first() {}; export const second = () => {}',
    1,
  ],
  ['two-in-one', 'export const first = () => {}, second = () => {}', 1],
  [
    'duplicate-alias',
    'function create() {}; export { create, create as factory }',
    1,
  ],
  [
    'default-and-named',
    'export default () => {}; export const create = () => {}',
    1,
  ],
  [
    'three-types',
    'export type Input = {}; export interface Output {}; export type Extra = {}',
    1,
  ],
  [
    'type-specifiers',
    'type A = {}; type B = {}; type C = {}; export { type A, type B, type C }',
    1,
  ],
  ['constant', 'export const value = 1', 1],
  ['class', 'export class Value {}', 1],
  ['enum', 'export enum Value { A }', 1],
  ['namespace', 'export namespace Value { export const inner = 1 }', 1],
  ['default-constant', 'export default 1', 1],
  ['local-constant', 'const value = 1; export { value }', 1],
  [
    'destructuring',
    'export const { first, second } = { first: 1, second: 2 }',
    2,
  ],
  ['array-destructuring', 'export const [first, ...rest] = [1, 2]', 2],
  ['reexport', 'export { create } from "./other"', 1],
  ['type-reexport', 'export type { Input } from "./other"', 1],
  ['star', 'export * from "./other"', 1],
  ['namespace-reexport', 'export * as other from "./other"', 1],
  [
    'imported-function',
    'import { create } from "./other"; export { create }',
    1,
  ],
  [
    'cyclic-alias',
    'const first = second; const second = first; export { first }',
    1,
  ],
  ['export-assignment', 'const value = 1; export = value', 1],
] as const

describe('max-exports', () => {
  let directory: string
  let diagnostics: { code: string; filename: string }[]

  beforeAll(() => {
    directory = mkdtempSync(path.join(os.tmpdir(), 'max-exports-'))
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
          'view-router/max-exports': ['error', { functions: 1, types: 2 }],
        },
        overrides: [
          {
            files: ['forbidden.ts'],
            rules: { 'view-router/max-exports': 'error' },
          },
          {
            files: ['constants-allowed.ts'],
            rules: { 'view-router/max-exports': ['error', { others: 1 }] },
          },
        ],
      }),
    )
    for (const [name, source] of cases) {
      writeFileSync(path.join(directory, `${name}.ts`), source)
    }
    writeFileSync(
      path.join(directory, 'forbidden.ts'),
      'export function create() {}; export type Input = {}; export const value = 1',
    )
    writeFileSync(
      path.join(directory, 'constants-allowed.ts'),
      'export const value = 1',
    )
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

  test.each(cases)('%s のexport制約を検証すること', (name, _source, count) => {
    expect(
      diagnostics
        .filter(
          (diagnostic) => path.basename(diagnostic.filename) === `${name}.ts`,
        )
        .map((diagnostic) => diagnostic.code),
    ).toEqual(Array.from({ length: count }, () => 'view-router(max-exports)'))
  })

  test('設定を省略するとすべてのexportを禁止すること', () => {
    expect(
      diagnostics.filter(
        (diagnostic) => path.basename(diagnostic.filename) === 'forbidden.ts',
      ),
    ).toHaveLength(3)
  })

  test('othersの上限を指定すると定数を許可できること', () => {
    expect(
      diagnostics.filter(
        (diagnostic) =>
          path.basename(diagnostic.filename) === 'constants-allowed.ts',
      ),
    ).toHaveLength(0)
  })
})

import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { afterAll, beforeAll, describe, expect, test } from 'vitest'

import { createImportChecker } from './index.ts'

describe('allowed-imports', () => {
  let root: string
  let workflow: string

  beforeAll(() => {
    root = mkdtempSync(path.join(os.tmpdir(), 'allowed-imports-'))
    workflow = path.join(root, 'src/features/first/workflow.ts')

    const fixture = {
      'package.json': JSON.stringify({ name: 'fixture', type: 'module' }),
      'tsconfig.json': JSON.stringify({
        compilerOptions: {
          moduleResolution: 'bundler',
          paths: { 'src/*': ['./src/*'] },
        },
        include: ['src'],
      }),
      'src/features/first/workflow.ts': '',
      'src/features/first/errors.ts': '',
      'src/features/second/workflow.ts': '',
      'src/features/second/errors.ts': '',
      'src/repositories/device/errors.ts': '',
    }

    for (const [filename, content] of Object.entries(fixture)) {
      const target = path.join(root, filename)
      mkdirSync(path.dirname(target), { recursive: true })
      writeFileSync(target, content)
    }
    symlinkSync(
      path.join(root, 'src/features/first'),
      path.join(root, 'linked'),
      'dir',
    )
  })

  afterAll(() => {
    rmSync(root, { recursive: true, force: true })
  })

  test.each([
    ['@view-router/domain/device', true],
    ['@view-router/database/tables/devices', false],
    ['./errors', true],
    ['src/features/first/errors', true],
    ['src/features/second/errors', false],
    ['src/repositories/device/errors', true],
    ['../../repositories/device/errors', true],
    ['./missing', false],
  ])('%s の許可判定は %s になること', (source, expected) => {
    const isAllowed = createImportChecker(workflow, {
      packages: ['@view-router/domain/**'],
      files: ['./errors.ts', 'src/repositories/**/errors.ts'],
    })

    expect(isAllowed(source)).toBe(expected)
  })

  test('相対パターンの基準は検査対象ファイルごとに変わること', () => {
    const isAllowed = createImportChecker(
      path.join(root, 'src/features/second/workflow.ts'),
      { files: ['./errors.ts'] },
    )

    expect(isAllowed('src/features/second/errors')).toBe(true)
  })

  test('許可リストが空ならimportを禁止すること', () => {
    const isAllowed = createImportChecker(workflow, {})

    expect(isAllowed('./errors')).toBe(false)
  })

  test.each([
    ['./errors', { files: ['./errors.ts'] }, true],
    [
      'src/features/first/errors',
      { files: ['src/features/first/errors.ts'] },
      true,
    ],
    ['src/features/second/errors', { files: ['./errors.ts'] }, false],
  ])(
    'シンボリックリンク経由でも %s の許可を判定できること',
    (source, options, expected) => {
      const isAllowed = createImportChecker(
        path.join(root, 'linked/workflow.ts'),
        options,
      )

      expect(isAllowed(source)).toBe(expected)
    },
  )
})

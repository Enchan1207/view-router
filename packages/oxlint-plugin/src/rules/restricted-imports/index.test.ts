import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { afterAll, beforeAll, describe, expect, test } from 'vitest'

import { createRestrictedImportChecker } from './index.ts'

describe('restricted-imports', () => {
  let root: string

  beforeAll(() => {
    root = mkdtempSync(path.join(os.tmpdir(), 'restricted-imports-'))
    const fixture = {
      'package.json': JSON.stringify({ name: 'fixture', type: 'module' }),
      'tsconfig.json': JSON.stringify({
        compilerOptions: {
          moduleResolution: 'bundler',
          paths: { 'src/*': ['./src/*'] },
        },
        include: ['src'],
      }),
      'src/features/first/infra.ts': '',
      'src/external/apns-client/index.ts': '',
      'src/lib/sender.ts': '',
    }

    for (const [filename, content] of Object.entries(fixture)) {
      const target = path.join(root, filename)
      mkdirSync(path.dirname(target), { recursive: true })
      writeFileSync(target, content)
    }
  })

  afterAll(() => {
    rmSync(root, { recursive: true, force: true })
  })

  test.each([
    ['src/external/apns-client', true],
    ['../../external/apns-client', true],
    ['src/lib/sender', false],
  ])('%s の禁止判定は %s になること', (source, expected) => {
    const isRestricted = createRestrictedImportChecker(
      path.join(root, 'src/features/first/infra.ts'),
      { files: ['**/src/external/**'] },
    )

    expect(isRestricted(source)).toBe(expected)
  })
})

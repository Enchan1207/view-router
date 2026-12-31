import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { afterAll, beforeAll, describe, expect, test } from 'vitest'

import { createCrossFeatureImportChecker } from './index.ts'

describe('no-cross-feature-imports', () => {
  let root: string

  beforeAll(() => {
    root = mkdtempSync(path.join(os.tmpdir(), 'no-cross-feature-imports-'))

    const fixture = {
      'package.json': JSON.stringify({ name: 'fixture', type: 'module' }),
      'tsconfig.json': JSON.stringify({
        compilerOptions: {
          moduleResolution: 'bundler',
          paths: { 'src/*': ['./src/*'] },
        },
        include: ['src'],
      }),
      'src/features/first/route.ts': '',
      'src/features/first/workflow.ts': '',
      'src/features/first/workflows/parse.ts': '',
      'src/features/first/child/route.tsx': '',
      'src/features/first/child/workflow.ts': '',
      'src/features/first/child/nested/route.ts': '',
      'src/features/second/route.ts': '',
      'src/features/second/workflow.ts': '',
      'src/features/handle-mail/action.ts': '',
      'src/features/handle-mail/workflows/parse.ts': '',
      'src/features/handle-other/action.ts': '',
      'src/features/unmarked/workflow.ts': '',
      'src/lib/logger.ts': '',
      'other/package.json': JSON.stringify({ name: 'other', type: 'module' }),
      'other/src/features/first/action.ts': '',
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
    ['first/workflow.ts', './workflows/parse', false],
    ['first/workflows/parse.ts', '../workflow', false],
    ['first/workflow.ts', 'src/features/second/workflow', true],
    ['first/workflow.ts', '../second/workflow', true],
    ['first/route.ts', './child/route', false],
    ['first/route.ts', './child/workflow', true],
    ['first/workflow.ts', './child/route', true],
    ['first/child/route.tsx', '../route', true],
    ['first/route.ts', './child/nested/route', true],
    ['first/route.ts', '../second/route', true],
    ['first/workflow.ts', 'src/lib/logger', false],
    ['first/workflow.ts', '../unmarked/workflow', true],
    ['first/route.ts', '../../../other/src/features/first/action', true],
  ])(
    '%s から %s へのimportの禁止判定は %s になること',
    (filename, source, expected) => {
      const { isRestricted } = createCrossFeatureImportChecker(
        path.join(root, 'src/features', filename),
        { featureMarkers: ['route.ts', 'route.tsx'] },
      )

      expect(isRestricted(source)).toBe(expected)
    },
  )

  test.each([
    ['handle-mail/action.ts', './workflows/parse', false],
    ['handle-mail/workflows/parse.ts', '../../handle-other/action', true],
  ])(
    'action.tsをマーカーにした場合、%s から %s への禁止判定は %s になること',
    (filename, source, expected) => {
      const { isRestricted } = createCrossFeatureImportChecker(
        path.join(root, 'src/features', filename),
        { featureMarkers: ['action.ts'] },
      )

      expect(isRestricted(source)).toBe(expected)
    },
  )

  test('マーカーの存在する祖先ディレクトリがなければ検出すること', () => {
    const { missingFeatureMarker } = createCrossFeatureImportChecker(
      path.join(root, 'src/features/unmarked/workflow.ts'),
      { featureMarkers: ['route.ts', 'route.tsx'] },
    )

    expect(missingFeatureMarker).toBe(true)
  })
})

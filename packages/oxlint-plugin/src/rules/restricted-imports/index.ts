import path from 'node:path'

import type { ESTree } from '@oxlint/plugins'
import { defineRule } from '@oxlint/plugins'
import { ResolverFactory } from 'oxc-resolver'

type RestrictedImportsOptions = {
  files?: string[]
}

const resolver = new ResolverFactory({
  tsconfig: 'auto',
  extensions: ['.ts', '.tsx', '.js', '.jsx', '.json'],
  conditionNames: ['import', 'default'],
})

export const createRestrictedImportChecker =
  (filename: string, { files = [] }: RestrictedImportsOptions) =>
  (source: string): boolean => {
    const { path: resolvedPath } = resolver.resolveFileSync(filename, source)
    if (resolvedPath === undefined) {
      return false
    }

    const target = resolvedPath.split(path.sep).join('/')
    return files.some((pattern) => path.posix.matchesGlob(target, pattern))
  }

export default defineRule({
  meta: {
    type: 'problem',
    docs: {
      description: '指定されたファイルからのimportを禁止する',
    },
    schema: [
      {
        type: 'object',
        properties: {
          files: { type: 'array', items: { type: 'string' } },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      restricted: 'このファイルから {{source}} をimportすることはできません',
    },
  },
  create(context) {
    const options = (context.options[0] ?? {}) as RestrictedImportsOptions
    const isRestricted = createRestrictedImportChecker(
      context.physicalFilename,
      options,
    )
    const check = (source: ESTree.StringLiteral) => {
      if (isRestricted(source.value)) {
        context.report({
          node: source,
          messageId: 'restricted',
          data: { source: source.value },
        })
      }
    }

    return {
      ImportDeclaration(node) {
        check(node.source)
      },
      ExportNamedDeclaration(node) {
        if (node.source !== null) {
          check(node.source)
        }
      },
      ExportAllDeclaration(node) {
        check(node.source)
      },
      TSImportType(node) {
        check(node.source)
      },
      ImportExpression(node) {
        if (
          node.source.type === 'Literal' &&
          typeof node.source.value === 'string'
        ) {
          check(node.source)
        }
      },
    }
  },
})

import { existsSync, realpathSync } from 'node:fs'
import path from 'node:path'

import type { ESTree } from '@oxlint/plugins'
import { defineRule } from '@oxlint/plugins'
import { ResolverFactory } from 'oxc-resolver'

export type AllowedImportsOptions = {
  packages?: string[]
  files?: string[]
}

const resolver = new ResolverFactory({
  tsconfig: 'auto',
  extensions: ['.ts', '.tsx', '.js', '.jsx', '.json'],
  conditionNames: ['import', 'default'],
})

const findPackageRoot = (directory: string): string | undefined => {
  if (existsSync(path.join(directory, 'package.json'))) {
    return directory
  }

  const parent = path.dirname(directory)
  return parent === directory ? undefined : findPackageRoot(parent)
}

const relativePath = (from: string, to: string) =>
  path.relative(from, to).split(path.sep).join('/')

const isRelativePattern = (pattern: string) =>
  pattern.startsWith('./') || pattern.startsWith('../')

const isPackageSpecifier = (source: string) =>
  !source.startsWith('.') && !source.startsWith('#') && !path.isAbsolute(source)

export const createImportChecker = (
  filename: string,
  { packages = [], files = [] }: AllowedImportsOptions,
) => {
  const physicalFilename = existsSync(filename)
    ? realpathSync(filename)
    : filename
  const directory = path.dirname(physicalFilename)
  const packageRoot = findPackageRoot(directory)

  return (source: string): boolean => {
    if (
      isPackageSpecifier(source) &&
      packages.some((pattern) => path.posix.matchesGlob(source, pattern))
    ) {
      return true
    }

    if (files.length === 0) {
      return false
    }

    const { path: resolvedPath } = resolver.resolveFileSync(
      physicalFilename,
      source,
    )
    if (resolvedPath === undefined) {
      return false
    }

    return files.some((pattern) => {
      if (isRelativePattern(pattern)) {
        const target = relativePath(directory, resolvedPath)
        const glob = pattern.startsWith('./') ? pattern.slice(2) : pattern
        return path.posix.matchesGlob(target, glob)
      }

      if (packageRoot === undefined) {
        return false
      }

      const target = relativePath(packageRoot, resolvedPath)
      // パッケージルート基準のパターンで別パッケージを許可しない
      return (
        target !== '..' &&
        !target.startsWith('../') &&
        !path.isAbsolute(target) &&
        path.posix.matchesGlob(target, pattern)
      )
    })
  }
}

export default defineRule({
  meta: {
    type: 'problem',
    docs: {
      description: '指定されたパッケージとファイルからのimportのみを許可する',
    },
    schema: [
      {
        type: 'object',
        properties: {
          packages: { type: 'array', items: { type: 'string' } },
          files: { type: 'array', items: { type: 'string' } },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      notAllowed: 'このファイルから {{source}} をimportすることはできません',
    },
  },
  create(context) {
    const options = (context.options[0] ?? {}) as AllowedImportsOptions
    const isAllowedImport = createImportChecker(
      context.physicalFilename,
      options,
    )
    const check = (source: ESTree.StringLiteral) => {
      if (!isAllowedImport(source.value)) {
        context.report({
          node: source,
          messageId: 'notAllowed',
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

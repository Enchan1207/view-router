import { existsSync, realpathSync } from 'node:fs'
import path from 'node:path'

import type { ESTree } from '@oxlint/plugins'
import { defineRule } from '@oxlint/plugins'
import { ResolverFactory } from 'oxc-resolver'

type NoCrossFeatureImportsOptions = {
  featureMarkers: string[]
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

const isInside = (directory: string, filename: string): boolean => {
  const relative = path.relative(directory, filename)
  return (
    relative !== '' &&
    relative !== '..' &&
    !relative.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relative)
  )
}

const findFeaturesDirectory = (filename: string): string | undefined => {
  const packageRoot = findPackageRoot(path.dirname(filename))
  if (packageRoot === undefined) {
    return undefined
  }

  const directory = path.join(packageRoot, 'src/features')
  return isInside(directory, filename) ? directory : undefined
}

const findFeatureRoot = (
  directory: string,
  featuresDirectory: string,
  markers: string[],
): string | undefined => {
  if (!isInside(featuresDirectory, directory)) {
    return undefined
  }

  if (markers.some((marker) => existsSync(path.join(directory, marker)))) {
    return directory
  }

  return findFeatureRoot(path.dirname(directory), featuresDirectory, markers)
}

export const createCrossFeatureImportChecker = (
  filename: string,
  { featureMarkers }: NoCrossFeatureImportsOptions,
) => {
  const physicalFilename = existsSync(filename)
    ? realpathSync(filename)
    : filename
  const featuresDirectory = findFeaturesDirectory(physicalFilename)
  const featureRoot =
    featuresDirectory === undefined
      ? undefined
      : findFeatureRoot(
          path.dirname(physicalFilename),
          featuresDirectory,
          featureMarkers,
        )

  const isRestricted = (source: string): boolean => {
    if (featuresDirectory === undefined || featureRoot === undefined) {
      return false
    }

    const { path: resolvedPath } = resolver.resolveFileSync(
      physicalFilename,
      source,
    )
    if (resolvedPath === undefined) {
      return false
    }

    const target = existsSync(resolvedPath)
      ? realpathSync(resolvedPath)
      : resolvedPath
    const targetFeaturesDirectory = findFeaturesDirectory(target)
    if (targetFeaturesDirectory === undefined) {
      return false
    }
    if (targetFeaturesDirectory !== featuresDirectory) {
      return true
    }

    const targetFeatureRoot = findFeatureRoot(
      path.dirname(target),
      featuresDirectory,
      featureMarkers,
    )
    if (targetFeatureRoot === undefined) {
      return true
    }
    if (targetFeatureRoot === featureRoot) {
      return false
    }

    // 親featureのマーカーから直接の子featureのマーカーへの依存のみを許可する
    return !(
      path.dirname(physicalFilename) === featureRoot &&
      featureMarkers.includes(path.basename(physicalFilename)) &&
      path.dirname(target) === targetFeatureRoot &&
      featureMarkers.includes(path.basename(target)) &&
      findFeatureRoot(
        path.dirname(targetFeatureRoot),
        featuresDirectory,
        featureMarkers,
      ) === featureRoot
    )
  }

  return {
    missingFeatureMarker:
      featuresDirectory !== undefined && featureRoot === undefined,
    isRestricted,
  }
}

export default defineRule({
  meta: {
    type: 'problem',
    docs: {
      description: '異なるfeature間のimportを禁止する',
    },
    schema: [
      {
        type: 'object',
        properties: {
          featureMarkers: {
            type: 'array',
            items: { type: 'string' },
            minItems: 1,
            uniqueItems: true,
          },
        },
        required: ['featureMarkers'],
        additionalProperties: false,
      },
    ],
    messages: {
      restricted: '異なるfeatureの {{source}} をimportすることはできません',
      missingFeatureMarker: '所属featureを特定するモジュールが存在しません',
    },
  },
  create(context) {
    const options = (context.options[0] ?? {
      featureMarkers: [],
    }) as NoCrossFeatureImportsOptions
    const { isRestricted, missingFeatureMarker } =
      createCrossFeatureImportChecker(context.physicalFilename, options)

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
      Program(node) {
        if (missingFeatureMarker) {
          context.report({ node, messageId: 'missingFeatureMarker' })
        }
      },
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

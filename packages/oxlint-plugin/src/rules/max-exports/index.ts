import type { ESTree } from '@oxlint/plugins'
import { defineRule } from '@oxlint/plugins'

type ExportKind = 'functions' | 'types' | 'others'
type ExportLimits = Partial<Record<ExportKind, number>>

const bindingNames = (pattern: ESTree.BindingPattern): string[] => {
  if (pattern.type === 'Identifier') {
    return [pattern.name]
  }
  if (pattern.type === 'AssignmentPattern') {
    return bindingNames(pattern.left)
  }
  if (pattern.type === 'ObjectPattern') {
    return pattern.properties.flatMap((property) =>
      bindingNames(
        property.type === 'RestElement' ? property.argument : property.value,
      ),
    )
  }
  return pattern.elements.flatMap((element) => {
    if (element === null) {
      return []
    }
    return bindingNames(
      element.type === 'RestElement' ? element.argument : element,
    )
  })
}

const declarationEntries = (node: ESTree.Node): [string, ESTree.Node][] => {
  if (node.type === 'VariableDeclaration') {
    return node.declarations.flatMap((declaration) =>
      bindingNames(declaration.id).map((name): [string, ESTree.Node] => [
        name,
        declaration.id.type === 'Identifier' && declaration.init !== null
          ? declaration.init
          : declaration,
      ]),
    )
  }
  if ('id' in node && node.id?.type === 'Identifier') {
    return [[node.id.name, node]]
  }
  return []
}

const classify = (
  node: ESTree.Node,
  locals: Map<string, ESTree.Node>,
  seen = new Set<string>(),
): ExportKind => {
  if (
    node.type === 'FunctionDeclaration' ||
    node.type === 'FunctionExpression' ||
    node.type === 'ArrowFunctionExpression' ||
    node.type === 'TSDeclareFunction'
  ) {
    return 'functions'
  }
  if (
    node.type === 'TSTypeAliasDeclaration' ||
    node.type === 'TSInterfaceDeclaration'
  ) {
    return 'types'
  }
  if (
    node.type === 'TSAsExpression' ||
    node.type === 'TSSatisfiesExpression' ||
    node.type === 'TSTypeAssertion' ||
    node.type === 'TSNonNullExpression' ||
    node.type === 'ParenthesizedExpression'
  ) {
    return classify(node.expression, locals, seen)
  }
  if (node.type === 'Identifier') {
    const local = locals.get(node.name)
    if (local === undefined || seen.has(node.name)) {
      return 'others'
    }
    seen.add(node.name)
    return classify(local, locals, seen)
  }
  return 'others'
}

export default defineRule({
  meta: {
    type: 'problem',
    docs: { description: '種類ごとにexport数の上限を制限する' },
    schema: [
      {
        type: 'object',
        properties: {
          functions: { type: 'integer', minimum: 0 },
          types: { type: 'integer', minimum: 0 },
          others: { type: 'integer', minimum: 0 },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      exceeded: '{{kind}}のexportは最大{{limit}}個までです',
      reexport: '別ファイルからの再exportは許可されていません',
    },
  },
  create(context) {
    const options = (context.options[0] ?? {}) as ExportLimits
    const limits = { functions: 0, types: 0, others: 0, ...options }

    const locals = new Map<string, ESTree.Node>()
    const exports = new Map<string, { kind: ExportKind; node: ESTree.Node }>()
    const addExport = (name: string, kind: ExportKind, node: ESTree.Node) => {
      exports.set(`${kind}:${name}`, { kind, node })
    }

    return {
      Program(program) {
        for (const statement of program.body) {
          const declaration =
            statement.type === 'ExportNamedDeclaration'
              ? statement.declaration
              : statement
          if (declaration !== null) {
            for (const [name, node] of declarationEntries(declaration)) {
              const previous = locals.get(name)
              if (
                previous === undefined ||
                classify(node, locals) !== 'types'
              ) {
                locals.set(name, node)
              }
            }
          }
        }
      },
      ExportNamedDeclaration(statement) {
        if (statement.parent.type === 'Program') {
          if (statement.source === null) {
            if (statement.declaration === null) {
              for (const specifier of statement.specifiers) {
                const name =
                  specifier.exported.type === 'Identifier'
                    ? specifier.exported.name
                    : specifier.exported.value
                const kind =
                  statement.exportKind === 'type' ||
                  specifier.exportKind === 'type'
                    ? 'types'
                    : classify(specifier.local, locals)
                addExport(name, kind, specifier)
              }
            } else {
              const entries = declarationEntries(statement.declaration)
              for (const [name, node] of entries) {
                addExport(name, classify(node, locals), statement)
              }
              // 文字列名のnamespace等、名前を列挙できない宣言も禁止対象に含める
              if (entries.length === 0) {
                addExport(
                  context.sourceCode.getText(statement),
                  'others',
                  statement,
                )
              }
            }
          } else {
            context.report({ node: statement, messageId: 'reexport' })
          }
        }
      },
      ExportAllDeclaration(node) {
        if (node.parent.type === 'Program') {
          context.report({ node, messageId: 'reexport' })
        }
      },
      ExportDefaultDeclaration(node) {
        if (node.parent.type === 'Program') {
          addExport('default', classify(node.declaration, locals), node)
        }
      },
      TSExportAssignment(node) {
        addExport('export=', 'others', node)
      },
      TSNamespaceExportDeclaration(node) {
        addExport('export as namespace', 'others', node)
      },
      'Program:exit'() {
        const counts = { functions: 0, types: 0, others: 0 }
        for (const { kind, node } of exports.values()) {
          counts[kind] += 1
          if (counts[kind] > limits[kind]) {
            context.report({
              node,
              messageId: 'exceeded',
              data: { kind, limit: limits[kind] },
            })
          }
        }
      },
    }
  },
})

import type { ESTree } from '@oxlint/plugins'
import { defineRule } from '@oxlint/plugins'

const isStringLiteralIndex = (node: ESTree.TSType): boolean => {
  if (node.type === 'TSUnionType') {
    return node.types.some(isStringLiteralIndex)
  }

  if (node.type === 'TSParenthesizedType') {
    return isStringLiteralIndex(node.typeAnnotation)
  }

  return (
    node.type === 'TSLiteralType' &&
    node.literal.type === 'Literal' &&
    typeof node.literal.value === 'string'
  )
}

export default defineRule({
  meta: {
    type: 'problem',
    docs: {
      description: '文字列リテラルによるプロパティ型の取得を禁止する',
    },
    schema: [],
    messages: {
      restricted:
        '独立した契約を保つため、必要なプロパティの型を明示的に定義してください',
    },
  },
  create(context) {
    return {
      TSIndexedAccessType(node) {
        if (isStringLiteralIndex(node.indexType)) {
          context.report({
            node,
            messageId: 'restricted',
          })
        }
      },
    }
  },
})

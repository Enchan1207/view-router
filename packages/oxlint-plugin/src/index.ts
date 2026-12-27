import { definePlugin } from '@oxlint/plugins'

import allowedImports from './rules/allowed-imports/index.ts'
import maxExports from './rules/max-exports/index.ts'

export default definePlugin({
  meta: { name: '@view-router/oxlint-plugin' },
  rules: {
    'allowed-imports': allowedImports,
    'max-exports': maxExports,
  },
})

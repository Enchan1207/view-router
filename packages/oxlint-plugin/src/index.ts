import { definePlugin } from '@oxlint/plugins'

import allowedImports from './rules/allowed-imports/index.ts'

export default definePlugin({
  meta: { name: '@view-router/oxlint-plugin' },
  rules: {
    'allowed-imports': allowedImports,
  },
})

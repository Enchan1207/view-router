import { definePlugin } from '@oxlint/plugins'

import allowedImports from './rules/allowed-imports/index.ts'
import maxExports from './rules/max-exports/index.ts'
import noCrossFeatureImports from './rules/no-cross-feature-imports/index.ts'
import noLiteralPropertyAccessTypes from './rules/no-literal-property-access-types/index.ts'
import restrictedImports from './rules/restricted-imports/index.ts'

export default definePlugin({
  meta: { name: '@view-router/oxlint-plugin' },
  rules: {
    'allowed-imports': allowedImports,
    'max-exports': maxExports,
    'no-cross-feature-imports': noCrossFeatureImports,
    'no-literal-property-access-types': noLiteralPropertyAccessTypes,
    'restricted-imports': restrictedImports,
  },
})

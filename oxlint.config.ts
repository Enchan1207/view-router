import { defineConfig } from 'oxlint'
import { match } from 'ts-pattern'

type RestrictedGlobalEntry = {
  name: string
  message: string
}

type RestrictedGlobalFilePath =
  | 'default'
  | '**/*.test.ts'
  | '**/scripts/**/*.ts'
  | '**/*.config.ts'

const getRestrictedGlobals = (path: RestrictedGlobalFilePath) => {
  const pathSpecific = match(path)
    .returnType<RestrictedGlobalEntry[]>()
    .with('default', () => [
      {
        name: 'Error',
        message:
          '各レイヤに定義されたErrorクラスをextendあるいは参照してください',
      },
    ])
    .with('**/*.test.ts', () => [
      // no restricted globals yet
    ])
    .with('**/scripts/**/*.ts', () => [
      // no restricted globals yet
    ])
    .with('**/*.config.ts', () => [
      // no restricted globals yet
    ])
    .exhaustive()

  const common: RestrictedGlobalEntry[] = [
    {
      name: 'Date',
      message: 'Date型を直接利用してはいけません',
    },
  ]

  return [...pathSpecific, ...common]
}

export default defineConfig({
  categories: {
    correctness: 'error',
    suspicious: 'error',
    pedantic: 'error',
    perf: 'error',
    restriction: 'error',
    style: 'error',
    nursery: 'error',
  },
  env: {
    node: true,
    builtin: true,
  },
  options: {
    typeAware: true,
    typeCheck: true,
  },
  plugins: ['eslint', 'typescript', 'unicorn', 'oxc', 'import', 'vitest'],
  jsPlugins: [
    {
      name: 'simple-import-sort',
      specifier: 'eslint-plugin-simple-import-sort',
    },
    {
      name: 'view-router',
      specifier: '@view-router/oxlint-plugin',
    },
  ],
  ignorePatterns: ['**/worker-configuration.d.ts'],
  rules: {
    'typescript/no-restricted-types': [
      'error',
      {
        types: {
          Pick: '独立した契約を保つため、必要なプロパティを明示的に定義してください',
          Omit: '独立した契約を保つため、必要なプロパティを明示的に定義してください',
        },
      },
    ],
    'view-router/no-literal-property-access-types': 'error',
    'simple-import-sort/imports': 'error',
    'simple-import-sort/exports': 'error',
    'view-router/restricted-imports': [
      'error',
      { files: ['**/src/external/**', '**/packages/admin/src/client/**'] },
    ],

    'capitalized-comments': 'off',
    'no-warning-comments': 'off',
    'oxc/no-async-await': 'off',
    'no-magic-numbers': 'off',
    'no-undefined': 'off',
    'typescript/prefer-readonly-parameter-types': 'off',
    'import/unambiguous': 'off',
    'unicorn/numeric-separators-style': 'off',
    'max-classes-per-file': 'off',
    'import/max-dependencies': 'off',
    'max-statements': 'off',
    'arrow-body-style': 'off',
    'vitest/no-commented-out-tests': 'off',
    'oxc/no-rest-spread-properties': 'off',
    'typescript/no-unsafe-type-assertion': 'off',
    'oxc/no-optional-chaining': 'off',
    'no-ternary': 'off',
    'max-lines-per-function': 'off',
    'prefer-destructuring': 'off',
    'import/no-namespace': 'off',
    'max-lines': 'off',
    'unicorn/no-array-reduce': 'off',
    'unicorn/prefer-global-this': 'off',
    'vitest/require-hook': 'off',
    'one-var': 'off',
    'non-nullable-type-assertion-style': 'off',

    'no-continue': 'off',

    // require-await と衝突する
    'typescript/promise-function-async': 'off',

    'import/no-unassigned-import': [
      'error',
      {
        // dotenv/config のみをimportしたいケースがある
        allow: ['dotenv/config'],
      },
    ],

    'no-duplicate-imports': [
      'error',
      {
        allowSeparateTypeImports: true,
      },
    ],

    'import/no-default-export': 'off',
    'import/no-named-export': 'off',
    'import/no-nodejs-modules': 'off',
    'import/prefer-default-export': 'off',
    'import/exports-last': 'off',
    'import/group-exports': 'off',
    'import/no-relative-parent-imports': 'off',

    // これを禁止する理由はない
    'typescript/no-empty-interface': 'off',

    // organize import と衝突するうえ、常にautofixできるとも限らないため、価値が薄い
    'sort-imports': 'off',

    // オブジェクトのキー順に意味を持たせたいケースがある
    'sort-keys': 'off',

    'unicorn/max-nested-calls': ['error', { max: 4 }],
    'unicorn/no-array-callback-reference': 'off',

    'id-length': [
      'error',
      {
        // 型パラメータ T を使いたい
        checkGeneric: false,
        exceptions: [
          // Valibot
          'v',
          // Hono context
          'c',
        ],
      },
    ],

    // 同一構造のinterfaceを別名で定義したいことがある
    '@typescript-eslint/no-empty-object-type': 'off',

    // typeとinterfaceの選択をlinterに区別させたくないケースがある
    'typescript/consistent-type-definitions': 'off',

    // 戻り値の型が極端に長くなることがある
    'typescript/explicit-module-boundary-types': 'off',
    'typescript/explicit-function-return-type': 'off',

    // andThrough, orThroughでnullを返したいケースがある
    'no-null': 'off',

    // 機械的にundefinedリテラルを消去すべきではない
    'unicorn/no-useless-undefined': 'off',

    // 別にeslint-disableが記載されていてもok
    'unicorn/no-abusive-eslint-disable': 'off',

    'no-restricted-globals': [
      'error',
      { globals: getRestrictedGlobals('default') },
    ],
  },
  overrides: [
    {
      files: ['packages/api/src/features/**'],
      rules: {
        'view-router/no-cross-feature-imports': [
          'error',
          { featureMarkers: ['route.ts', 'route.tsx'] },
        ],
      },
    },
    {
      files: ['packages/admin/src/features/**'],
      rules: {
        'view-router/no-cross-feature-imports': [
          'error',
          { featureMarkers: ['route.ts', 'route.tsx'] },
        ],
      },
    },
    {
      files: ['packages/email-router/src/features/**'],
      rules: {
        'view-router/no-cross-feature-imports': [
          'error',
          { featureMarkers: ['action.ts'] },
        ],
      },
    },
    {
      files: [
        'packages/**/src/features/**/action.ts',
        'packages/**/src/features/**/route.ts',
        'packages/**/src/features/**/route.tsx',
        'packages/**/src/external/**/*.ts',
      ],
      rules: {
        // route/action から external へのアクセスは許可するが、client へのアクセスは許可しない
        'view-router/restricted-imports': [
          'error',
          { files: ['**/packages/admin/src/client/**'] },
        ],
      },
    },
    {
      files: ['packages/admin/src/client/**/*.{ts,tsx}'],
      env: {
        browser: true,
        node: false,
      },
      rules: {
        'view-router/restricted-imports': [
          'error',
          { files: ['**/src/external/**'] },
        ],
        'view-router/allowed-imports': [
          'error',
          {
            packages: [
              'hono/jsx/dom',
              'hono/jsx/dom/client',
              'hono/client',
              '@lucide/hono',
              '@view-router/foundation/date',
              'ts-pattern',
            ],
            files: [
              'src/client/**',
              'src/components/**',
              'src/lib/date/index.ts',
            ],
          },
        ],
      },
    },
    {
      files: ['packages/admin/src/components/**/*.{ts,tsx}'],
      excludeFiles: ['**/*.test.ts'],
      env: {
        node: false,
      },
      rules: {
        'view-router/allowed-imports': [
          'error',
          {
            packages: ['hono/jsx', '@lucide/hono'],
            files: ['src/components/**'],
          },
        ],
      },
    },
    {
      files: ['**/*.test.ts'],
      rules: {
        'init-declarations': 'off',
        'view-router/no-literal-property-access-types': 'off',

        /** expect.any(...) がこのルールに引っ掛かる */
        'typescript/no-unsafe-assignment': 'off',

        /** 1test-1expect */
        'vitest/max-expects': ['error', { max: 1 }],

        /** testを使う */
        'vitest/consistent-test-it': ['error', { fn: 'test' }],

        /** テストケース名を制約する必要はない */
        'vitest/prefer-describe-function-title': 'off',

        /** フックを禁止する必要はない */
        'vitest/no-hooks': 'off',

        /** importは明示しておきたい */
        'vitest/no-importing-vitest-globals': 'off',

        /** タイムアウトを設ける必要はない */
        'vitest/require-test-timeout': 'off',

        /** アサーション数を明示する必要はない */
        'vitest/prefer-expect-assertions': 'off',

        /** toBeTruthy, Falsyを使わない */
        'vitest/prefer-to-be-truthy': 'off',
        'vitest/prefer-to-be-falsy': 'off',

        'no-restricted-globals': [
          'error',
          { globals: getRestrictedGlobals('**/*.test.ts') },
        ],
      },
    },
    {
      files: ['**/*.config.ts'],
      rules: {
        'no-console': 'off',
        'no-restricted-globals': [
          'error',
          { globals: getRestrictedGlobals('**/*.config.ts') },
        ],
      },
    },
    {
      files: ['**/scripts/**/*.ts'],
      rules: {
        'no-restricted-globals': [
          'error',
          { globals: getRestrictedGlobals('**/scripts/**/*.ts') },
        ],
      },
    },
    {
      files: ['packages/api/src/**/*.ts'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            paths: [
              {
                name: '@hono/standard-validator',
                message: 'use src/middlewares/validator instead',
              },
            ],
          },
        ],
      },
    },
    {
      files: ['packages/**/src/features/**/workflow.ts'],
      rules: {
        'view-router/allowed-imports': [
          'error',
          {
            packages: ['@view-router/domain/**', '@view-router/foundation/**'],
            files: ['./errors.ts', 'src/lib/**'],
          },
        ],
        'view-router/max-exports': [
          'error',
          {
            functions: 1,
            types: 2,
            others: 0,
          },
        ],
      },
    },
    {
      files: [
        'packages/**/src/features/**/repository.ts',
        'packages/**/src/repositories/**/*.ts',
      ],
      rules: {
        'view-router/allowed-imports': [
          'error',
          {
            packages: [
              '@view-router/database/**',
              '@view-router/foundation/**',
              '@view-router/domain/**',
              'drizzle-orm',
              'src/lib/**',
            ],
            files: [
              './errors.ts',
              'src/repositories/error.ts',
              'src/repositories/*/errors.ts',
            ],
          },
        ],
        'view-router/max-exports': [
          'error',
          {
            types: 0,
            others: 0,
          },
        ],
      },
    },
    {
      files: ['packages/**/src/features/**/errors.ts'],
      rules: {
        'view-router/allowed-imports': [
          'error',
          {
            packages: [
              '@view-router/foundation/**',
              '@view-router/domain/**',
              'src/lib/**',
            ],
          },
        ],
        'view-router/max-exports': [
          'error',
          {
            functions: 0,
            types: 0,
          },
        ],
      },
    },
    {
      files: ['packages/**/src/features/**/schema.ts'],
      rules: {
        'view-router/allowed-imports': [
          'error',
          {
            files: ['src/schemas/**/*.ts'],
            packages: [
              'valibot',
              '@view-router/domain/**',
              '@view-router/foundation/**',
            ],
          },
        ],
      },
    },
  ],
})

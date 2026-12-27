# @view-router/oxlint-plugin

## allowed-imports

ファイルごとに import できるパッケージ・ファイルを制限する。
ルートの Oxlint から `view-router/allowed-imports` として使用できる。

```ts
{
  files: ['packages/**/src/**/workflow.ts'],
  rules: {
    'view-router/allowed-imports': [
      'error',
      {
        packages: ['@view-router/domain/**', '@view-router/foundation/**'],
        files: ['./errors.ts', 'src/repositories/**/errors.ts'],
      },
    ],
  },
}
```

- `packages`: パッケージ名・サブパスの glob。import 文に記述された文字列と照合する。
  `drizzle-orm` と `drizzle-orm/**` のように、パッケージそのものとサブパスは区別する。
- `files`: oxc-resolver で解決されたファイルパスの glob。
  - `./`・`../` で始まる場合、検査対象ファイルのディレクトリを基準とする。
  - それ以外は所属パッケージのルート（最寄りの `package.json` の位置）を基準とする。
  - ファイルの拡張子を含めて指定する。`src/*` 等の tsconfig のパスエイリアスで import した場合も、同一の解決先なら同じ制約が適用される。

いずれかのパターンに一致する場合のみ許可する。いずれのリストも省略可能で、
両方が空の場合はすべての対象 import を禁止する。

静的 import（型のみの import を含む）、re-export、TypeScript の import 型が対象。
動的 import や CommonJS の require は対象外。
`packages` による許可はパッケージの存在確認を行わない。

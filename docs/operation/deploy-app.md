# アプリケーションのデプロイ

pnpm workspaceのサブパッケージ `email-router` からwrangler CLIを呼び出すことができます。

```sh
pnpm -F email-router wrangler
```

## デプロイ

```sh
pnpm -F email-router wrangler deploy --env=prod
```

## シークレットの登録

**NOTE**: これによりアプリケーションがデプロイされます。

```sh
pnpm -F email-router wrangler secret put <name> --env=prod
```

## 管理画面 (admin)

### ローカル開発

```sh
pnpm -F admin dev
```

ローカルではWranglerの `access.dev` によりAccessの認証済みコンテキストが模擬されます。D1には既存パッケージと共通の `packages/database/.wrangler/state` のローカルデータを使用します。

### 初回デプロイ

Zero Trust OrganizationとIdPの事前設定を済ませ、次の順に実行します。

```sh
terraform -chdir=./infra/env/prod init
terraform -chdir=./infra/env/prod apply
pnpm -F admin build
pnpm -F admin deploy
```

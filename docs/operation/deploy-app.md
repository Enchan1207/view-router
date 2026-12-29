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

ローカル開発ではAccessによる認証は行いません。D1には既存パッケージと共通の `packages/database/.wrangler/state` のローカルデータを使用します。

### 初回デプロイ

管理画面の認証・認可はCloudflare Accessに委譲しています。Worker自体は認証済みコンテキストを検証しません。デプロイ前に管理画面のカスタムドメイン全体がAccessの対象であることと、`workers.dev` およびプレビューURLが無効であることを確認してください。

Zero Trust OrganizationとIdPの事前設定を済ませ、次の順に実行します。

```sh
terraform -chdir=./infra/env/prod init
terraform -chdir=./infra/env/prod apply
pnpm -F admin build
pnpm -F admin deploy
```

デプロイ後は未認証のブラウザから `/transactions` とHTMLが参照するCSSのURLにアクセスし、いずれもAccessによって保護されていることを確認してください。認証後は取引一覧とCSSが正常に表示されることを確認してください。

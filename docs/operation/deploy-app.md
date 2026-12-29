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

ローカルではWranglerの `access.dev` によりAccessの認証済みコンテキストが模擬されます。本番環境にはこの設定を含めません。D1には既存パッケージと共通の `packages/database/.wrangler/state` のローカルデータを使用します。

### 初回デプロイ

Zero Trust OrganizationとIdPの事前設定を済ませ、未認証状態で管理画面が公開されないように、必ず次の順に実行します。

```sh
terraform -chdir=./infra/env/prod init
terraform -chdir=./infra/env/prod apply
pnpm -F admin build
pnpm -F admin deploy
```

`admin` はWranglerで直接デプロイします。Cloudflare Accessの認証済みコンテキスト（`ctx.access`）がWorkerに直接渡る構成を維持するため、Static Assetsを使用しません。

デプロイ後、`https://admin.view-router.enchan.me` で未認証の場合にAccessへ誘導され、許可されたアカウントでのみ管理画面が表示されることを確認してください。Worker自体もAccessによる認証済みコンテキストがない場合は403を返します。

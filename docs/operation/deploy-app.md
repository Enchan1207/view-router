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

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

## API: デバイスアクセストークンの導入時の注意点 (#8)

`0001_device_access_token` は `devices.access_token_hash` を NOT NULL / UNIQUE として追加するマイグレーションです。

適用前に、対象のD1で `SELECT COUNT(*) FROM devices;` の結果が 0 であることを確認してください。
既存デバイスの認証資格は復元できないため、レコードが存在する場合はマイグレーションの適用を停止し、再登録を含めた移行方針を決定してください。
既存レコードを暗黙に削除したり、ダミーのトークンハッシュを設定したりすることはありません。

マイグレーションを適用した後にAPIをデプロイしてください。

登録完了時の `access_token` は原文を一度だけ返します。登録完了のレスポンスを受信できなかった場合や端末でトークンを紛失した場合は、再登録が必要です。

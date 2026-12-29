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

Zero Trust OrganizationとIdPの事前設定を済ませ、次の順に実行します。

```sh
terraform -chdir=./infra/env/prod init
terraform -chdir=./infra/env/prod apply
pnpm -F admin build
pnpm -F admin deploy
```

## 通知Worker (notifications)

通知Queueを消費して、APNsトークン登録済みデバイスへ取引IDの通知を送ります。
TerraformでWorkerとQueueを作成してから、APNs秘密鍵を登録してデプロイします。

```sh
pnpm -F notifications wrangler secret put APNS_PRIVATE_KEY --env=prod
pnpm -F notifications deploy
```

APNsのTeam ID・Key ID・Topic・送信環境は `packages/notifications/wrangler.jsonc` で設定します。
ローカル環境はsandbox、本番環境はproductionを使用します。

### メッセージと再試行

Queue名は本番が `view-router-notifications-prod`、ローカルが `view-router-notifications-local` です。
producerは履歴の保存完了後に次の形式でメッセージを投入します。

```json
{ "transactionId": "TRANSACTION_01ARZ3NDEKTSV4RRFFQ69G5FAV" }
```

consumerはメッセージごとにackまたはretryを行います。不正なメッセージとAPNsの恒久的な拒否（429を除く4xx）はログに残してackします。D1取得失敗・通信失敗・429・5xxなどはretryします。宛先がない場合もackします。

再試行は最大3回、間隔は15分です。DLQは設けず、上限到達後はQueuesがメッセージを削除します。送信結果はWorkerのログで確認します。

部分成功後も再試行では全宛先へ送信するため、成功済み端末への重複通知が起こり得ます。Queuesの再配信による重複も許容します。送信履歴や重複排除は実装していません。

email-routerは `NOTIFICATIONS` bindingから同じQueueへ投入します。notificationsを先にデプロイしてから、email-routerをビルド・デプロイしてください。

```sh
pnpm -F email-router build
pnpm -F email-router wrangler deploy --env=prod
```

切り替え後もメールは従来どおり `FORWARD_TO` へ転送します。Queue投入に失敗した場合、保存済みの履歴は残し、失敗をログに記録して転送します。保存とQueue投入は一体のトランザクションではないため、この場合の通知依頼は自動復旧されません。

実機で通知経路を確認した後、email-routerの旧APNs秘密鍵を削除できます。`FORWARD_TO` は引き続き必要です。

```sh
pnpm -F email-router wrangler secret delete APNS_PRIVATE_KEY --env=prod
```

### 検証

```sh
pnpm -F notifications test --run
```

単体テストでworkflowと送信結果の集計、インテグレーションテストでローカルD1・APNs通信のモック・Queueメッセージのack／retryを検証します。実際のAPNs配信は行いません。

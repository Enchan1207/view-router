# 通知サービスエクステンション

取引IDだけをプッシュ通知に含め、端末で取引詳細を取得して通知文面を更新する。

## ペイロード

```json
{
  "aps": {
    "alert": {
      "title": "VIEWカードの利用がありました",
      "body": "詳細はアプリで確認できます"
    },
    "mutable-content": 1,
    "sound": "default"
  },
  "transaction_id": "TRANSACTION_01ARZ3NDEKTSV4RRFFQ69G5FAV"
}
```

`transaction_id` はAPIと同じ `TRANSACTION_` + ULID形式。送信側では取引の保存完了後に通知する。
通知送信処理自体はこの実装には含まれない。

取得成功時は、タイトルを「VIEWカードの利用がありました」、本文を
「テスト店舗で1,234円の利用がありました」の形式に更新する。
通知の取引ID、サウンドなど、文面以外の情報は保持する。

不正なペイロード、認証情報なし、Keychainへのアクセス失敗、APIエラー、デコード失敗、
実行期限到達時には元の通知をそのまま返す。拡張が起動しない場合も元の文面が表示される。
時間切れにはTaskをキャンセルし、遅れて返った取得結果は反映しない。
完了ハンドラは通知ごとに一度だけ呼ぶ。

## 責務と認証

- `NotificationService`: handlerとFeatureの依存を組み立て、OSの受信・期限コールバックをhandlerへ渡す。
- `Handlers/NotificationHandler`: Task・期限・フォールバック・一度だけの完了を管理する。
  取引IDや文面には依存せず、通知を更新する非同期処理を受け取る。
- `Models/TransactionNotificationPayload`: 受信ペイロードの型と取引IDの検証。
- `Features/BuildTransactionNotification`: ペイロードを解釈し、取引取得、通知文面の生成・適用を行う。
  元の通知を変更せず、更新したコピーを返す。
- `Infra/NotificationTransactionProvider`: CoreのKeychainとAPIを拡張向けに組み立てる。
- `ViewRouterCore`: 認証情報の保存・読み出しと認証付きAPI通信、取引詳細取得。

アプリと拡張は `$(AppIdentifierPrefix)me.enchan.view-router.credentials` を共有Keychainグループとして使う。
両ターゲットのentitlementsとInfo.plistの `CredentialAccessGroup` を同じ値にする。
`ClientConfiguration` はAPIのURLと、ビルド時に展開された共有グループ名を提供する。
署名時のプロビジョニングプロファイルでも、両ターゲットにこのグループの利用が許可されている必要がある。

拡張ではKeychainから都度トークンを読み、401を受けても削除しない。
アプリ本体のセッション管理は従来通り認証状態を管理する。
Keychainの保護属性は `AfterFirstUnlockThisDeviceOnly` のため、再起動後の初回アンロック前は
詳細取得ができず、元の通知を表示する。旧グループの保存済みトークンは移行しない。

## 検証

```sh
xcodebuild test \
  -project client/view-router-client.xcodeproj \
  -scheme NotificationServiceTests \
  -destination 'platform=iOS Simulator,name=iPhone 17 Pro' \
  CODE_SIGNING_ALLOWED=NO
```

テストターゲットでは拡張と同じソースをコンパイルし、OSの起動や本番APIへの接続なしに
通知処理と完了制御を検証する。APIはURLProtocolによるスタブで認証ヘッダとデコードを確認する。
署名済みのアプリ・拡張間のKeychain共有とAPNsからの実際の起動は、実機で別途確認する。

# Client Model Tests

アプリのModelに操作とStoreの応答を与え、表示に使う状態と副作用を検証する。
UI操作や実際の通信・Keychainへのアクセスは行わない。

- `TransactionListModelTests`: 更新、ページング、失敗後の再試行、キャンセル、古い応答の破棄
- `SessionModelTests`: 認証復元、資格情報の保存と失効、通信失敗、古いトークンへの拒否応答
- `RegistrationModelTests`: 登録開始、承認、期限切れ、キャンセル、完了・保存の再試行

リポジトリのルートで実行する。利用可能なシミュレータに合わせてdestinationを変更できる。

```sh
xcodebuild test \
  -project client/view-router-client.xcodeproj \
  -scheme ClientModelTests \
  -destination 'platform=iOS Simulator,name=iPhone 17 Pro' \
  CODE_SIGNING_ALLOWED=NO
```

`ClientModelTests`はアプリの起動を必要としないテストターゲット。
対象の本体ソースはコピーせず、Xcodeプロジェクトの`Client model sources`から直接コンパイルする。
Modelの追加時は、そのファイルをテストターゲットのCompile Sourcesにも追加する。
本体と同じMainActorのデフォルト分離・concurrency・import visibility設定を使用する。

非同期処理の競合は`SuspendedRequest`で応答のタイミングを制御する。
ポーリングの待機秒数やprivateな世代番号などには依存せず、利用者に見える結果を確認する。

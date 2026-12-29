# AGENTS.md

このプロジェクトは以下の構造からなる:

- Cloudflare Worker
  - packages/email-router:
    - Email Routing Rule により起動
    - 取引履歴の情報をパースして保存する
    - システムに登録されたデバイスへプッシュ通知を配信する
  - packages/api:
    - カスタムドメインにてインターネットへ公開
    - クライアントアプリがシステムとやり取りするための基盤を提供する
  - packages/admin:
    - Cloudflare Accessに保護された管理者向けWorker
    - デバイス登録や取引履歴の管理機能を提供する
- iOS App
  - client:
    - SwiftUIアプリケーション
    - apiを呼び出してデバイスの登録や取引履歴の参照などの機能をユーザへ提供する
    - プッシュ通知を受け取るための枠であり、システムへアクセスするクライアントでもある

## Rules

### プロジェクト共通

- Lint違反の解消を目的とした抑制コメントの追加や閾値の変更は、事前に相談する。

### TypeScript project

TSプロジェクトを操作する際は以下のルールに従う

#### Package Dependencies

- 常にpnpmを使う
- 共通で利用するパッケージは workspace rootに配置する

#### Task

実装タスクの終了後は以下の処理を行う

- 対象のファイルに対し workspace root スクリプト `fmt`, `lint` をかける
- 対象の機能に対しパッケージスクリプト `test` を実行する
  - インテグレーションテストの実行にあたっては権限昇格後に実行する

これらが正常終了することを確認し、問題があれば修正する

### SwiftUI Application

SwiftUIプロジェクトを操作する際は以下のルールに従う

#### Task

実装タスクの終了後は以下の処理を行う

- 対象のファイルに対し `swift format` を利用してフォーマットをかける
- 対象のファイルに対し `swiftlint lint` を利用してlintをかける
  - 環境にないなどの理由でSwiftLintを利用できない場合はこの手順をスキップし、CIに頼ってもよい (CIではXcodeのbuild phaseに組み込まれる形でLintが構成されている)

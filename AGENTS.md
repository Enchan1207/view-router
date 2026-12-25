# AGENTS.md

## Rules

### Package dependencies

- 常にpnpmを使う
- 共通で利用するパッケージは workspace rootに配置する

### Task

実装タスクの終了後は以下の処理を行う

- 対象のファイルに対し workspace root スクリプト `fmt`, `lint` をかける
- 対象の機能に対しパッケージスクリプト `test` を実行する
  - インテグレーションテストの実行にあたっては権限昇格後に実行する

これらが正常終了することを確認し、問題があれば修正する

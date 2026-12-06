# インフラのデプロイ

環境変数が正しく構成され、読み込まれていることを確認します。詳細は[初期環境の構築](./bootstrap.md)を参照してください。

インフラの環境は `infra/env/*` に定義されています。リポジトリルートで以下を実行します。

```
terraform -chdir=./infra/env/<environment> <init|plan|apply|destroy>
```

このほか基本的な利用法は通常のTerraformに準じます。

# 初期環境の構築

本リポジトリをクローンしてVSCode workspaceを開き、以下の手順で環境を構築します。
とくに指定のない限り、コマンドはリポジトリルートで実行します。

## 0. Requirements

- CLI
  - pnpm
  - direnv
- 環境
  - Cloudflareアカウント
  - Terraform state管理用のS3あるいは互換ストレージによるバケット

## 1. 環境設定ファイルの準備

```sh
cp .envrc.sample .envrc
```

各行に適切な値を設定して保存し、以下を実行します。

```sh
direnv allow
```

## 2. 依存関係の導入

```sh
pnpm i
```

## 3. インフラの準備

`<env>` に設定する値は、ディレクトリ `infra/env` 以下に対応します。

```sh
terraform -chdir=./infra/env/<env> init
```

# 初期環境の構築

本リポジトリをクローンしてVSCode workspaceを開き、以下の手順で環境を構築します。
とくに指定のない限り、コマンドはリポジトリルートで実行します。

## 基本的な手順

### 0. Requirements

- CLI
  - pnpm
  - direnv
- 環境
  - Cloudflareアカウント
  - Terraform state管理用のS3あるいは互換ストレージによるバケット

### 1. 環境設定ファイルの準備

```sh
cp .envrc.sample .envrc
```

各行に適切な値を設定して保存し、以下を実行します。

```sh
direnv allow
```

### 2. 依存関係の導入

```sh
pnpm i
```

### 3. インフラの準備

`<env>` に設定する値は、ディレクトリ `infra/env` 以下に対応します。

```sh
terraform -chdir=./infra/env/<env> init
```

## 初回デプロイ時の注意点

本リポジトリではインフラ(Terraform)とアプリ(Wrangler)を分離してデプロイしています。この都合上、構築にあたりいくつか注意点があります。

### Email Routing ルールを構成するためにWorkerの実体が必要

Email RoutingルールはTerraform側で構成されますが、 `apply` するには実体をもつWorkerが必要です。

リソース `cloudflare_worker` によってつくられるのはWorkerの名前や設定のみであるため、Cloudflareはこのリソースをルールの適用先として利用することができません。

以上の制約から、インフラを構築する際は以下の手順で行う必要があります。

1. `wrangler secrets put` で `FORWARD_TO` を登録するか、
   `email-router` をデプロイする。
2. `terraform apply` を実行する。
3. 1. で実施していない場合は `email-router` をデプロイする。

### 管理画面のAccessの事前設定

`admin` をデプロイする前に、Cloudflare Zero TrustでOrganizationを初期設定し、利用するIdentity Providerを設定してください。OrganizationとIdPはアカウント共通の設定として、このリポジトリのTerraform管理対象外とします。

`.envrc` の `ADMIN_ALLOWED_EMAILS` に、アクセスを許可するメールアドレスをJSON配列として指定します。既に `.envrc` を作成済みの場合は `.envrc.sample` に追加された設定も取り込んでください。

Terraformに使用するCloudflare API Tokenには、既存の権限に加えて `Access: Apps and Policies Write` が必要です。

管理画面の初回デプロイでは、先に `terraform apply` でAccess Applicationと許可ポリシーを構成してから、`admin` をデプロイしてください。詳しくは[アプリケーションのデプロイ](./deploy-app.md)を参照してください。

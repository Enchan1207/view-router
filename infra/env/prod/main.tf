terraform {
  backend "s3" {
    bucket = "terraform-remote-state"
    key    = "view-router/view-router-prod.tfstate"
    region = "auto"

    // R2のための設定
    skip_credentials_validation = true
    skip_metadata_api_check     = true
    skip_region_validation      = true
    skip_requesting_account_id  = true
    skip_s3_checksum            = true
    use_path_style              = true
  }
}

// 環境変数より注入
variable "cloudflare_account_id" {
  type = string
}

module "cloudflare_workers" {
  source                = "../../modules/cloudflare_workers"
  cloudflare_account_id = var.cloudflare_account_id
  worker_name           = "view-router-prod"
}

module "d1_database" {
  source                = "../../modules/cloudflare_d1"
  cloudflare_account_id = var.cloudflare_account_id
  database_name         = "view-router-prod"
}

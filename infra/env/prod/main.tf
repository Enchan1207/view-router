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

//
// 環境変数
//

variable "cloudflare_account_id" {
  type = string
}

variable "cloudflare_zone_id" {
  type = string
}

variable "email_routing_recipient_address" {
  type = string
}

variable "admin_allowed_emails" {
  type = set(string)
}

//
// モジュール定義
//

module "email_router" {
  source                = "../../modules/worker"
  cloudflare_account_id = var.cloudflare_account_id
  worker_name           = "view-router-email-router-prod"
}

module "api" {
  source                = "../../modules/worker"
  cloudflare_account_id = var.cloudflare_account_id
  worker_name           = "view-router-api-prod"
}

module "admin" {
  source                = "../../modules/worker"
  cloudflare_account_id = var.cloudflare_account_id
  worker_name           = "view-router-admin-prod"
}

module "notifications" {
  source                = "../../modules/worker"
  cloudflare_account_id = var.cloudflare_account_id
  worker_name           = "view-router-notifications-prod"
}

module "notifications_queue" {
  source                = "../../modules/queue"
  cloudflare_account_id = var.cloudflare_account_id
  queue_name            = "view-router-notifications-prod"
}

module "admin_access" {
  source                = "../../modules/access_application"
  cloudflare_account_id = var.cloudflare_account_id
  application_name      = "VIEW-router Admin"
  domain                = "admin.view-router.enchan.me"
  allowed_emails        = var.admin_allowed_emails
}

module "app_database" {
  source                = "../../modules/d1_database"
  cloudflare_account_id = var.cloudflare_account_id
  database_name         = "view-router-prod"
}

module "view_card_email" {
  source            = "../../modules/email_routing_rule"
  zone_id           = var.cloudflare_zone_id
  recipient_address = var.email_routing_recipient_address
  worker_name       = module.email_router.worker_name
}

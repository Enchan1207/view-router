terraform {
  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "5.30.0"
    }
  }
}

variable "cloudflare_account_id" {
  type = string
}

variable "queue_name" {
  type = string
}

resource "cloudflare_queue" "this" {
  account_id = var.cloudflare_account_id
  queue_name = var.queue_name
}

output "queue_id" {
  value = cloudflare_queue.this.id
}

output "queue_name" {
  value = cloudflare_queue.this.queue_name
}

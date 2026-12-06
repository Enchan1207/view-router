terraform {
  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "5.30.0"
    }
  }
}

variable "zone_id" {
  type = string
}

variable "recipient_address" {
  type = string
}

variable "worker_name" {
  type = string
}

resource "cloudflare_email_routing_rule" "worker" {
  zone_id = var.zone_id
  name    = "Route ${var.recipient_address} to ${var.worker_name}"
  enabled = true

  matchers = [{
    type  = "literal"
    field = "to"
    value = var.recipient_address
  }]

  actions = [{
    type  = "worker"
    value = [var.worker_name]
  }]
}

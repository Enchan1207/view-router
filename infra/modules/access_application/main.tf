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

variable "application_name" {
  type = string
}

variable "domain" {
  type = string
}

variable "allowed_emails" {
  type = set(string)

  validation {
    condition     = length(var.allowed_emails) > 0 && alltrue([for email in var.allowed_emails : length(trimspace(email)) > 0])
    error_message = "At least one non-empty administrator email is required."
  }
}

resource "cloudflare_zero_trust_access_application" "this" {
  account_id = var.cloudflare_account_id
  name       = var.application_name
  type       = "self_hosted"
  domain     = var.domain

  destinations = [{
    type = "public"
    uri  = var.domain
  }]

  policies = [{
    name       = "Allow administrators"
    decision   = "allow"
    precedence = 1
    include = [for email in var.allowed_emails : {
      email = {
        email = email
      }
    }]
  }]
}

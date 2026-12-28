declare namespace Cloudflare {
  interface Env {
    D1: D1Database
    FORWARD_TO: string
    APNS_TEAM_ID: string
    APNS_KEY_ID: string
    APNS_PRIVATE_KEY: string
    APNS_TOPIC: string
    APNS_ENVIRONMENT: string
  }
}

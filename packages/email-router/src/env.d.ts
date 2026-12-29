declare namespace Cloudflare {
  interface Env {
    D1: D1Database
    NOTIFICATIONS: Queue
    FORWARD_TO: string
  }
}

interface Env {
  D1: D1Database
  CLOUDFLARE_ENV: 'local' | 'prod'
}

declare namespace Cloudflare {
  interface Env {
    D1: D1Database
    CLOUDFLARE_ENV: 'local' | 'prod'
  }
}

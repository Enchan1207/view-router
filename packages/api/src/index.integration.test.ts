import { env } from 'cloudflare:workers'
import { describe, expect, test } from 'vitest'

import app from './index'

describe('APIのキャッシュ制御', () => {
  test.each([
    { path: '/registration', status: 400 },
    { path: '/not-found', status: 404 },
  ])(
    'エラーレスポンス ($status) がキャッシュされないこと',
    async ({ path, status }) => {
      const response = await app.request(path, {}, env)

      expect(response.status).toBe(status)
      expect(response.headers.get('Cache-Control')).toBe('no-store')
    },
  )
})

import { describe, expect, test } from 'vitest'

import worker from './index'

const env = {} as Parameters<typeof worker.fetch>[1]
const url = 'https://admin.view-router.enchan.me'

describe('管理画面の認証', () => {
  test('認証済みコンテキストがない場合は拒否する', async () => {
    const request = new Request(url, {
      headers: { 'Cf-Access-Jwt-Assertion': 'unverified' },
    })
    const response = await worker.fetch(request, env, {} as ExecutionContext)

    expect(response.status).toBe(403)
  })

  test('認証済みコンテキストがある場合は表示する', async () => {
    const ctx = {
      access: {
        aud: 'view-router-admin-local',
        getIdentity: () => Promise.resolve(undefined),
      },
    } as ExecutionContext
    const response = await worker.fetch(new Request(url), env, ctx)

    expect(response.status).toBe(200)
  })
})

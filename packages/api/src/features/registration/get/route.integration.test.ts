import { dayjs } from '@view-router/foundation/date'
import { env } from 'cloudflare:workers'
import { drizzle } from 'drizzle-orm/d1'
import { testClient } from 'hono/testing'
import { afterAll, beforeAll, describe, vi } from 'vitest'

import app from './route'

describe('GET /registration', () => {
  const now = dayjs('2026-08-08T12:34:56')
  const db = drizzle(env.D1)
  const client = testClient(app, env)

  beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(now.toDate())
  })

  afterAll(() => {
    vi.useRealTimers()
  })

  describe('正常系: 登録待ち', () => {
    // TODO
  })

  describe('正常系: 承認済み', () => {
    // TODO
  })

  describe('正常系: 繰り返し照会', () => {
    // TODO
  })

  describe('異常系: トークン未指定', () => {
    // TODO
  })

  describe('異常系: 消費済み', () => {
    // TODO
  })

  describe('異常系: 存在しない', () => {
    // TODO
  })

  describe('異常系: 期限切れ', () => {
    // TODO
  })
})

import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import { provisionDeviceRegistration } from './logic'
import { dayjs } from '@view-router/foundation/date'

describe('provisionDeviceRegistration', () => {
  const now = dayjs('2026-08-08T12:34:56')

  let actual: ReturnType<typeof provisionDeviceRegistration>

  beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(now.toDate())

    actual = provisionDeviceRegistration(now.timestamp())
  })

  afterAll(() => {
    vi.useRealTimers()
  })

  test('期限が10分後であること', () => {
    expect(actual[0].expiresAt).toBe(now.add(10, 'minute').timestamp())
  })
})

import { dayjs } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import { afterAll, assert, beforeAll, describe, expect, test, vi } from 'vitest'

import { createStartDeviceRegistrationWorkflow } from './workflow'

describe('createStartDeviceRegistrationWorkflow', () => {
  describe('正常系 - 登録トークンを発行できること', () => {
    const now = dayjs('2026-08-08T12:34:56')

    const workflow = createStartDeviceRegistrationWorkflow({
      saveDeviceRegistration: (registration) => Promise.resolve(registration),
    })

    let actual: Awaited<ReturnType<typeof workflow>>

    beforeAll(async () => {
      vi.useFakeTimers()
      vi.setSystemTime(now.toDate())

      actual = await workflow({
        context: {
          now: now.timestamp(),
        },
      })
    })

    afterAll(() => {
      vi.useRealTimers()
    })

    test('期限が10分後に設定されること', () => {
      assert(Result.isSuccess(actual))

      const expiresAt = actual.value.registration.expiresAt
      expect(expiresAt).toBe(now.add(10, 'minute').timestamp())
    })
  })
})

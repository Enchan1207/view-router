import { dayjs } from '@view-router/foundation/date'
import { afterAll, assert, beforeAll, describe, expect, test, vi } from 'vitest'

import { createGetDeviceRegistrationWorkflow } from './workflow'
import { createDeviceRegistrationId } from '@view-router/domain/device-registration'
import type {
  DeviceRegistration,
  DeviceRegistrationCode,
  DeviceRegistrationTokenHash,
} from '@view-router/domain/device-registration'
import { Result } from '@view-router/foundation/result'
import { DeviceRegistrationNotFoundError } from './errors'
import { DeviceRegistrationExpiredError } from '@view-router/domain/device-registration/errors'
import { provisionDeviceRegistration } from '@view-router/domain/device-registration/logic'

describe('createGetDeviceRegistrationWorkflow', () => {
  const now = dayjs('2026-08-08T12:34:56')

  beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(now.timestamp())
  })

  afterAll(() => {
    vi.useRealTimers()
  })

  describe('正常系: デバイス登録が見つかる', () => {
    const [registration, token] = provisionDeviceRegistration(now.timestamp())

    const workflow = createGetDeviceRegistrationWorkflow({
      findDeviceRegistration: (tokenHash) =>
        Promise.resolve(
          tokenHash === registration.tokenHash ? registration : undefined,
        ),
    })

    let actual: Awaited<ReturnType<typeof workflow>>

    beforeAll(async () => {
      actual = await workflow({
        input: {
          token,
        },
        context: {
          now: now.timestamp(),
        },
      })
    })

    test('ワークフローが成功すること', () => {
      expect(Result.isSuccess(actual)).toBe(true)
    })

    test('イベントオブジェクトからエンティティを取得できること', () => {
      assert(Result.isSuccess(actual))
      expect(actual.value.registration).toStrictEqual(registration)
    })
  })

  describe('異常系: デバイス登録が見つからない', () => {
    const workflow = createGetDeviceRegistrationWorkflow({
      findDeviceRegistration: () => Promise.resolve(undefined),
    })

    let actual: Awaited<ReturnType<typeof workflow>>

    beforeAll(async () => {
      actual = await workflow({
        input: {
          token: 'registration_token',
        },
        context: {
          now: now.timestamp(),
        },
      })
    })

    test('ワークフローが失敗すること', () => {
      expect(Result.isSuccess(actual)).toBe(false)
    })

    test('想定通りのエラーが報告されること', () => {
      assert(Result.isFailure(actual))
      expect(actual.error).toBeInstanceOf(DeviceRegistrationNotFoundError)
    })
  })

  describe('異常系: デバイス登録が期限切れ', () => {
    const registration: DeviceRegistration = {
      id: createDeviceRegistrationId(),
      state: 'pending',
      code: '01234567' as DeviceRegistrationCode,
      tokenHash: 'token-hash' as DeviceRegistrationTokenHash,
      expiresAt: now.subtract(1, 'minute').timestamp(),

      createdAt: now.subtract(1, 'minute').timestamp(),
      updatedAt: now.subtract(1, 'minute').timestamp(),
    }

    const workflow = createGetDeviceRegistrationWorkflow({
      findDeviceRegistration: () => Promise.resolve(registration),
    })

    let actual: Awaited<ReturnType<typeof workflow>>

    beforeAll(async () => {
      actual = await workflow({
        input: {
          token: 'registration_token',
        },
        context: {
          now: now.timestamp(),
        },
      })
    })

    test('ワークフローが失敗すること', () => {
      expect(Result.isSuccess(actual)).toBe(false)
    })

    test('想定通りのエラーが報告されること', () => {
      assert(Result.isFailure(actual))
      expect(actual.error).toBeInstanceOf(DeviceRegistrationExpiredError)
    })
  })
})

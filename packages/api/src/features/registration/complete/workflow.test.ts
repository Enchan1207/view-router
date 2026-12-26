import { hashDeviceAccessToken } from '@view-router/domain/device/logic'
import { DeviceRegistrationExpiredError } from '@view-router/domain/device-registration/errors'
import { provisionDeviceRegistration } from '@view-router/domain/device-registration/logic'
import { dayjs } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import { afterAll, assert, beforeAll, describe, expect, test, vi } from 'vitest'

import {
  DeviceRegistrationCompletionConflictError,
  DeviceRegistrationNotFoundError,
} from './errors'
import { createCompleteDeviceRegistrationWorkflow } from './workflow'

describe('createCompleteDeviceRegistrationWorkflow', () => {
  const now = dayjs('2026-08-08T12:34:56')

  beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(now.timestamp())
  })

  afterAll(() => {
    vi.useRealTimers()
  })

  describe('正常系: デバイス登録を完了できる', () => {
    const [registration, token] = provisionDeviceRegistration(
      now.subtract(1, 'minute').timestamp(),
    )
    type Commit = Parameters<
      typeof createCompleteDeviceRegistrationWorkflow
    >[0]['commitDeviceRegistration']

    let persistedInput: Parameters<Commit>[0] | undefined

    const commitDeviceRegistration: Commit = (input) => {
      persistedInput = input

      return Promise.resolve(
        Result.succeed([
          { ...input.registration, state: 'consumed', updatedAt: input.now },
          input.device,
        ]),
      )
    }

    const workflow = createCompleteDeviceRegistrationWorkflow({
      findDeviceRegistration: (tokenHash) =>
        Promise.resolve(
          tokenHash === registration.tokenHash
            ? { ...registration, state: 'approved' }
            : undefined,
        ),
      commitDeviceRegistration,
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

    test('イベントオブジェクトからデバイスを取得できること', () => {
      assert(Result.isSuccess(actual))
      expect(actual.value.device).toStrictEqual({
        id: expect.any(String),
        accessTokenHash: hashDeviceAccessToken(actual.value.accessToken),
        createdAt: now.timestamp(),
      })
    })

    test('アクセストークンを登録トークンとは別に払い出すこと', () => {
      assert(Result.isSuccess(actual))
      expect(actual.value.accessToken).toMatch(/^[A-Za-z0-9_-]{43}$/u)
      expect(actual.value.accessToken).not.toBe(token)
    })

    test('永続化処理にはアクセストークンの原文を渡さないこと', () => {
      assert(Result.isSuccess(actual))
      expect(persistedInput).toStrictEqual({
        registration: { ...registration, state: 'approved' },
        device: actual.value.device,
        now: now.timestamp(),
      })
    })
  })

  describe('異常系: デバイス登録が見つからない', () => {
    const workflow = createCompleteDeviceRegistrationWorkflow({
      findDeviceRegistration: () => Promise.resolve(undefined),
      commitDeviceRegistration: () => {
        throw new Error('未取得の場合は保存しない')
      },
    })

    let actual: Awaited<ReturnType<typeof workflow>>

    beforeAll(async () => {
      actual = await workflow({
        input: { token: 'registration_token' },
        context: { now: now.timestamp() },
      })
    })

    test('想定通りのエラーが報告されること', () => {
      assert(Result.isFailure(actual))
      expect(actual.error).toBeInstanceOf(DeviceRegistrationNotFoundError)
    })

    test('エラーに登録トークンを含めないこと', () => {
      assert(Result.isFailure(actual))
      expect(actual.error.cause).toBeUndefined()
    })
  })

  describe('異常系: デバイス登録が期限切れ', () => {
    const [registration, token] = provisionDeviceRegistration(
      now.subtract(11, 'minute').timestamp(),
    )

    const workflow = createCompleteDeviceRegistrationWorkflow({
      findDeviceRegistration: (tokenHash) =>
        Promise.resolve(
          tokenHash === registration.tokenHash ? registration : undefined,
        ),
      commitDeviceRegistration: () => {
        throw new Error('期限切れの場合は保存しない')
      },
    })

    let actual: Awaited<ReturnType<typeof workflow>>

    beforeAll(async () => {
      actual = await workflow({
        input: { token },
        context: { now: now.timestamp() },
      })
    })

    test('想定通りのエラーが報告されること', () => {
      assert(Result.isFailure(actual))
      expect(actual.error).toBeInstanceOf(DeviceRegistrationExpiredError)
    })
  })

  describe('異常系: 完了処理が競合する', () => {
    const [registration, token] = provisionDeviceRegistration(now.timestamp())
    const error = new DeviceRegistrationCompletionConflictError(
      'デバイス登録の完了処理が競合しました',
      { id: registration.id },
    )

    const workflow = createCompleteDeviceRegistrationWorkflow({
      findDeviceRegistration: (tokenHash) =>
        Promise.resolve(
          tokenHash === registration.tokenHash
            ? { ...registration, state: 'approved' }
            : undefined,
        ),
      commitDeviceRegistration: () => Promise.resolve(Result.fail(error)),
    })

    let actual: Awaited<ReturnType<typeof workflow>>

    beforeAll(async () => {
      actual = await workflow({
        input: { token },
        context: { now: now.timestamp() },
      })
    })

    test('保存処理のDeviceRegistrationCompletionConflictErrorを失敗として返すこと', () => {
      assert(Result.isFailure(actual))
      expect(actual.error).toBeInstanceOf(
        DeviceRegistrationCompletionConflictError,
      )
    })
  })
})

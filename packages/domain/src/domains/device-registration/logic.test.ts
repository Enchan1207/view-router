import type { Timestamp } from '@view-router/foundation/date'
import { dayjs } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import * as v from 'valibot'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'

import type {
  DeviceRegistration,
  DeviceRegistrationCode,
  DeviceRegistrationTokenHash,
} from '.'
import { createDeviceRegistrationId, DeviceRegistrationIdSchema } from '.'
import {
  approveDeviceRegistration,
  provisionDeviceRegistration,
  validateDeviceRegistration,
} from './logic'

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

describe('validateDeviceRegistration', () => {
  const now = dayjs('2026-08-08T12:34:56')

  beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(now.toDate())
  })

  test.each(['approved', 'pending'] as const)(
    '状態 %s の登録では正常終了すること',
    (state) => {
      const registration: DeviceRegistration = {
        id: createDeviceRegistrationId(),
        state,
        code: '01234567' as DeviceRegistrationCode,
        tokenHash: 'token-hash' as DeviceRegistrationTokenHash,
        expiresAt: now.add(10, 'minute').timestamp(),

        createdAt: now.timestamp(),
        updatedAt: now.timestamp(),
      }

      const actual = validateDeviceRegistration(now.timestamp())(registration)

      expect(Result.isSuccess(actual)).toBe(true)
    },
  )

  test('消費済みの登録では異常終了すること', () => {
    const registration: DeviceRegistration = {
      id: createDeviceRegistrationId(),
      state: 'consumed',
      code: '01234567' as DeviceRegistrationCode,
      tokenHash: 'token-hash' as DeviceRegistrationTokenHash,
      expiresAt: now.add(10, 'minute').timestamp(),

      createdAt: now.timestamp(),
      updatedAt: now.timestamp(),
    }

    const actual = validateDeviceRegistration(now.timestamp())(registration)

    expect(Result.isFailure(actual)).toBe(true)
  })

  test.each([
    {
      expiresAt: now.timestamp(),
      expected: false,
    },
    {
      expiresAt: now.timestamp() + 1,
      expected: true,
    },
    {
      expiresAt: now.timestamp() - 1,
      expected: false,
    },
  ] as { expiresAt: Timestamp; expected: boolean }[])(
    '期限が $expiresAt なら結果は $expected になること',
    ({ expiresAt, expected }) => {
      const registration: DeviceRegistration = {
        id: createDeviceRegistrationId(),
        state: 'pending',
        code: '01234567' as DeviceRegistrationCode,
        tokenHash: 'token-hash' as DeviceRegistrationTokenHash,
        expiresAt,

        createdAt: now.timestamp(),
        updatedAt: now.timestamp(),
      }

      const actual = validateDeviceRegistration(now.timestamp())(registration)

      expect(Result.isSuccess(actual)).toBe(expected)
    },
  )
})

describe('approveDeviceRegistration', () => {
  const now = dayjs('2026-08-08T12:34:56').timestamp()
  const [registration] = provisionDeviceRegistration(now)

  test('有効な承認待ちの登録を承認する', () => {
    const actual = approveDeviceRegistration(now)(registration)

    expect(actual).toStrictEqual(
      Result.succeed({
        ...registration,
        state: 'approved',
        updatedAt: now,
      }),
    )
  })

  test.each(['approved', 'consumed'] as const)(
    '状態 %s の登録を再承認しない',
    (state) => {
      expect(
        Result.isFailure(
          approveDeviceRegistration(now)({
            ...registration,
            state,
          }),
        ),
      ).toBe(true)
    },
  )

  test('有効期限と同じ時刻の登録を承認しない', () => {
    expect(
      Result.isFailure(
        approveDeviceRegistration(registration.expiresAt)(registration),
      ),
    ).toBe(true)
  })

  test('発行した登録IDを検証できる', () => {
    expect(v.is(DeviceRegistrationIdSchema, registration.id)).toBe(true)
  })
})

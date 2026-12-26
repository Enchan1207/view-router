import { dayjs } from '@view-router/foundation/date'
import { describe, expect, test } from 'vitest'

import type { DeviceAccessToken } from '.'
import { createDevice, hashDeviceAccessToken } from './logic'

describe('hashDeviceAccessToken', () => {
  test('トークンのSHA-256ハッシュを16進数で返すこと', () => {
    expect(hashDeviceAccessToken('abc' as DeviceAccessToken)).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    )
  })
})

describe('createDevice', () => {
  const now = dayjs('2026-08-08T12:34:56').timestamp()
  const [device, accessToken] = createDevice(now)

  test('発行されるトークンが256bitのbase64url文字列であること', () => {
    expect(accessToken).toMatch(/^[A-Za-z0-9_-]{43}$/u)
    expect(Buffer.from(accessToken, 'base64url')).toHaveLength(32)
  })

  test('デバイスにはトークンのハッシュのみを保持すること', () => {
    expect(device).toStrictEqual({
      id: expect.any(String),
      accessTokenHash: hashDeviceAccessToken(accessToken),
      createdAt: now,
    })
    expect(device.accessTokenHash).not.toBe(accessToken)
  })

  test('デバイスごとに異なるトークンを発行すること', () => {
    const [, anotherAccessToken] = createDevice(now)
    expect(anotherAccessToken).not.toBe(accessToken)
  })
})

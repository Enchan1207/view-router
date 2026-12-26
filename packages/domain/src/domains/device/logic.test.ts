import { dayjs } from '@view-router/foundation/date'
import { describe, expect, test } from 'vitest'

import type { APNsToken } from '.'
import { createDevice, registerAPNsToken } from './logic'

describe('registerAPNsToken', () => {
  test('再登録時もトークンと更新日時だけを更新すること', () => {
    const now = dayjs('2026-08-08T12:34:56')
    const [device] = createDevice(now.subtract(1, 'minute').timestamp())
    const token = 'abcdef' as APNsToken
    const registered = { ...device, apnsToken: token }

    expect(registerAPNsToken(now.timestamp())(registered, token)).toStrictEqual(
      {
        ...registered,
        updatedAt: now.timestamp(),
      },
    )
  })
})

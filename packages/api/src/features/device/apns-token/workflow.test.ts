import type { APNsToken, Device } from '@view-router/domain/device'
import { createDevice } from '@view-router/domain/device/logic'
import { dayjs } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import { describe, expect, test, vi } from 'vitest'

import { createRegisterAPNsTokenWorkflow } from './workflow'

describe('createRegisterAPNsTokenWorkflow', () => {
  test('認証済みデバイスを更新して永続化し、イベントを返すこと', async () => {
    const now = dayjs('2026-08-08T12:34:56')
    const [device] = createDevice(now.subtract(1, 'minute').timestamp())
    const token = 'abcdef' as APNsToken
    const saveAPNsToken = vi.fn((updated: Device) => Promise.resolve(updated))
    const workflow = createRegisterAPNsTokenWorkflow({ saveAPNsToken })

    const actual = await workflow({
      input: { token },
      context: { device, now: now.timestamp() },
    })
    const expected = {
      ...device,
      apnsToken: token,
      updatedAt: now.timestamp(),
    }

    expect(saveAPNsToken).toHaveBeenCalledExactlyOnceWith(expected)
    expect(actual).toStrictEqual(Result.succeed({ device: expected }))
  })
})

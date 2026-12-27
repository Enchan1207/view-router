import type { APNsToken, Device } from '@view-router/domain/device'
import { createDevice } from '@view-router/domain/device/logic'
import { dayjs } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import { beforeAll, describe, expect, test } from 'vitest'

import { createRegisterAPNsTokenWorkflow } from './workflow'

describe('createRegisterAPNsTokenWorkflow', () => {
  describe('正常系: 認証済みデバイスのトークンを更新する', () => {
    const now = dayjs('2026-08-08T12:34:56')
    const [device] = createDevice(now.subtract(1, 'minute').timestamp())
    const token = 'abcdef' as APNsToken
    const savedDevices: Device[] = []
    const saveAPNsToken = (updated: Device) => {
      savedDevices.push(updated)
      return Promise.resolve(updated)
    }
    const workflow = createRegisterAPNsTokenWorkflow({ saveAPNsToken })

    const expected = {
      ...device,
      apnsToken: token,
      updatedAt: now.timestamp(),
    }

    let actual: Awaited<ReturnType<typeof workflow>>

    beforeAll(async () => {
      actual = await workflow({
        input: { token },
        context: { device, now: now.timestamp() },
      })
    })

    test('更新したデバイスを1回永続化すること', () => {
      expect(savedDevices).toStrictEqual([expected])
    })

    test('更新したデバイスをイベントとして返すこと', () => {
      expect(actual).toStrictEqual(Result.succeed({ device: expected }))
    })
  })
})

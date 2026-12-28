import type { Brand } from '@view-router/foundation/brand'
import type { Timestamp } from '@view-router/foundation/date'
import type * as v from 'valibot'

import { defineEntityId } from '../../lib/entity-id'

const entityId = defineEntityId('DEVICE')

export const DeviceIdSchema = entityId.schema
export type DeviceId = v.InferOutput<typeof DeviceIdSchema>

export const createDeviceId = entityId.factory

/** デバイスのアクセストークン */
export type DeviceAccessToken = Brand<string, 'device_access_token'>

/** デバイスのアクセストークンのハッシュ */
export type DeviceAccessTokenHash = Brand<string, 'device_access_token_hash'>

/** APNsのデバイストークン */
export type APNsToken = Brand<string, 'apns_token'>

/** 通知を受け取るデバイス */
export type Device = {
  id: DeviceId
  accessTokenHash: DeviceAccessTokenHash
  apnsToken: APNsToken | null

  createdAt: Timestamp
  updatedAt: Timestamp
}

/** APNsトークンを登録済みのデバイス */
export type SubscribedDevice = Device & {
  apnsToken: APNsToken
}

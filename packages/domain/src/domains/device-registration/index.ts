import type { Brand } from '@view-router/foundation/brand'
import type { Timestamp } from '@view-router/foundation/date'
import type * as v from 'valibot'

import { defineEntityId } from '../../lib/entity-id'

const entityId = defineEntityId('DEVICE_REGISTRATION')

export const DeviceRegistrationIdSchema = entityId.schema
export type DeviceRegistrationId = v.InferOutput<
  typeof DeviceRegistrationIdSchema
>

export const createDeviceRegistrationId = entityId.factory

/** デバイス登録コード */
export type DeviceRegistrationCode = Brand<string, 'device_registration_code'>

/** デバイス登録トークン */
export type DeviceRegistrationToken = Brand<string, 'device_registration_token'>

/** デバイス登録トークンのハッシュ */
export type DeviceRegistrationTokenHash = Brand<
  string,
  'device_registration_token_hash'
>

type Base = {
  id: DeviceRegistrationId

  code: DeviceRegistrationCode
  tokenHash: DeviceRegistrationTokenHash
  expiresAt: Timestamp

  createdAt: Timestamp
  updatedAt: Timestamp
}

export type PendingDeviceRegistration = Base & {
  state: 'pending'
}

export type ApprovedDeviceRegistration = Base & {
  state: 'approved'
}

export type ConsumedDeviceRegistration = Base & {
  state: 'consumed'
}

/** デバイス登録作業 */
export type DeviceRegistration =
  | PendingDeviceRegistration
  | ApprovedDeviceRegistration
  | ConsumedDeviceRegistration

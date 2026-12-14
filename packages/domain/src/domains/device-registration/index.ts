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

/** デバイス登録トークン */
export type DeviceRegistrationToken = Brand<string, 'device_registration_token'>

/** デバイス登録トークンのハッシュ */
export type DeviceRegistrationTokenHash = Brand<
  string,
  'device_registration_token_hash'
>

/** デバイス登録作業 */
export type DeviceRegistration = {
  id: DeviceRegistrationId

  state: 'pending' | 'approved' | 'consumed'
  tokenHash: DeviceRegistrationTokenHash

  expiresAt: Timestamp
  createdAt: Timestamp
  updatedAt: Timestamp
}

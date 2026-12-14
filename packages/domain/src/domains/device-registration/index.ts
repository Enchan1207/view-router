import type { Timestamp } from '@view-router/foundation/date'
import type * as v from 'valibot'

import { defineEntityId } from '../../lib/entity-id'

const entityId = defineEntityId('DEVICE_REGISTRATION')

export const DeviceRegistrationIdSchema = entityId.schema
export type DeviceRegistrationId = v.InferOutput<
  typeof DeviceRegistrationIdSchema
>

export const createDeviceRegistrationId = entityId.factory

/** デバイス登録作業 */
export type DeviceRegistration = {
  id: DeviceRegistrationId

  state: 'pending' | 'approved' | 'consumed'
  tokenHash: string

  expiresAt: Timestamp
  createdAt: Timestamp
  updatedAt: Timestamp
}

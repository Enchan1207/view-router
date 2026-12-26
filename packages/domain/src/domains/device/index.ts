import type { Timestamp } from '@view-router/foundation/date'
import type * as v from 'valibot'

import { defineEntityId } from '../../lib/entity-id'

const entityId = defineEntityId('DEVICE')

export const DeviceIdSchema = entityId.schema
export type DeviceId = v.InferOutput<typeof DeviceIdSchema>

export const createDeviceId = entityId.factory

/** 通知を受け取るデバイス */
export type Device = {
  id: DeviceId

  createdAt: Timestamp
}

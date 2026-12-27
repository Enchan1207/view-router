import { DeviceIdSchema } from '@view-router/domain/device'
import { TimestampSchema } from '@view-router/foundation/date'
import * as v from 'valibot'

const GetDeviceResponseSchema = v.object({
  id: DeviceIdSchema,
  created_at: TimestampSchema,
  apns_token_registered: v.boolean(),
})

export type GetDeviceResponse = v.InferOutput<typeof GetDeviceResponseSchema>

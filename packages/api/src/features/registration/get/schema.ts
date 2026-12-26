import { TimestampSchema } from '@view-router/foundation/date'
import * as v from 'valibot'

const GetDeviceRegistrationResponseSchema = v.object({
  state: v.string(),
  code: v.string(),
  expires_at: TimestampSchema,
})

export type GetDeviceRegistrationResponse = v.InferOutput<
  typeof GetDeviceRegistrationResponseSchema
>

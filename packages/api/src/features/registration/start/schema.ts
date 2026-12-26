import { TimestampSchema } from '@view-router/foundation/date'
import * as v from 'valibot'

export const StartDeviceRegistrationResponseSchema = v.object({
  registration: v.object({
    token: v.string(),
    code: v.string(),
  }),
  expires_at: TimestampSchema,
})

export type StartDeviceRegistrationResponse = v.InferOutput<
  typeof StartDeviceRegistrationResponseSchema
>

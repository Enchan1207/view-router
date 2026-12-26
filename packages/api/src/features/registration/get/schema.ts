import { TimestampSchema } from '@view-router/foundation/date'
import { BearerAuthorizationHeaderValueSchema } from 'src/schemas/authorization'
import * as v from 'valibot'

export const GetDeviceRegistrationHeaderSchema = v.object({
  authorization: BearerAuthorizationHeaderValueSchema,
})

const GetDeviceRegistrationResponseSchema = v.object({
  state: v.string(),
  code: v.string(),
  expires_at: TimestampSchema,
})

export type GetDeviceRegistrationResponse = v.InferOutput<
  typeof GetDeviceRegistrationResponseSchema
>

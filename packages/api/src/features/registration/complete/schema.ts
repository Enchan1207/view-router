import { BearerAuthorizationHeaderValueSchema } from 'src/schemas/authorization'
import * as v from 'valibot'

export const CompleteDeviceRegistrationHeaderSchema = v.object({
  authorization: BearerAuthorizationHeaderValueSchema,
})

const CompleteDeviceRegistrationResponseSchema = v.object({
  device_id: v.pipe(v.string(), v.nonEmpty()),
  access_token: v.pipe(v.string(), v.nonEmpty()),
})
export type CompleteDeviceRegistrationResponse = v.InferOutput<
  typeof CompleteDeviceRegistrationResponseSchema
>

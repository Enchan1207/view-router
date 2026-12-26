import * as v from 'valibot'

export const CompleteDeviceRegistrationQuerySchema = v.object({
  token: v.pipe(v.string(), v.nonEmpty()),
})

const CompleteDeviceRegistrationResponseSchema = v.object({
  device_id: v.pipe(v.string(), v.nonEmpty()),
  access_token: v.pipe(v.string(), v.nonEmpty()),
})
export type CompleteDeviceRegistrationResponse = v.InferOutput<
  typeof CompleteDeviceRegistrationResponseSchema
>

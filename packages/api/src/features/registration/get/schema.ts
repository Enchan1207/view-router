import * as v from 'valibot'

export const GetDeviceRegistrationQuerySchema = v.object({
  token: v.string(),
})

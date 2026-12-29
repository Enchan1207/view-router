import { DeviceRegistrationIdSchema } from '@view-router/domain/device-registration'
import * as v from 'valibot'

export const ApproveRegistrationFormSchema = v.object({
  id: DeviceRegistrationIdSchema,
})

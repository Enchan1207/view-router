import { DeviceIdSchema } from '@view-router/domain/device'
import * as v from 'valibot'

export const RevokeDeviceParamSchema = v.object({
  id: DeviceIdSchema,
})

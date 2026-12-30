import { DeviceRegistrationIdSchema } from '@view-router/domain/device-registration'
import { TimestampSchema } from '@view-router/foundation/date'
import * as v from 'valibot'

const ListRegistrationsResponseSchema = v.object({
  now: TimestampSchema,
  items: v.array(
    v.object({
      id: DeviceRegistrationIdSchema,
      code: v.string(),
      state: v.picklist(['pending', 'approved', 'consumed']),
      expires_at: TimestampSchema,
    }),
  ),
})

export type ListRegistrationsResponse = v.InferOutput<
  typeof ListRegistrationsResponseSchema
>

import { DeviceRegistrationIdSchema } from '@view-router/domain/device-registration'
import { TimestampSchema } from '@view-router/foundation/date'
import * as v from 'valibot'

export const ListQuerySchema = v.object({
  pending_only: v.optional(
    v.pipe(
      v.picklist(['true', 'false']),
      v.transform((value) => value === 'true'),
    ),
    'false',
  ),
})

const ListRegistrationsResponseSchema = v.object({
  now: TimestampSchema,
  items: v.array(
    v.object({
      id: DeviceRegistrationIdSchema,
      code: v.string(),
      state: v.picklist(['pending', 'approved', 'consumed', 'expired']),
      expired: v.boolean(),
      expires_at: TimestampSchema,
    }),
  ),
})

export type ListRegistrationsResponse = v.InferOutput<
  typeof ListRegistrationsResponseSchema
>

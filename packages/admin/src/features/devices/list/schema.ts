import * as v from 'valibot'

export const ListQuerySchema = v.object({
  subscribed: v.optional(
    v.pipe(
      v.picklist(['true', 'false']),
      v.transform((value) => value === 'true'),
    ),
  ),
})

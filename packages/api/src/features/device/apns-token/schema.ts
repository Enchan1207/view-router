import type { APNsToken } from '@view-router/domain/device'
import * as v from 'valibot'

export const RegisterAPNsTokenBodySchema = v.object({
  token: v.pipe(
    v.string(),
    v.regex(/^(?:[0-9a-f]{2})+$/iu),
    v.transform((token) => token as APNsToken),
  ),
})

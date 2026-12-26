import * as v from 'valibot'

export const BearerAuthorizationHeaderValueSchema = v.pipe(
  v.string(),
  v.regex(/^Bearer +\S+$/iu),
  v.transform((authorization) => authorization.replace(/^Bearer +/iu, '')),
)

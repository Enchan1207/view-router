import * as v from 'valibot'

export const DeviceRegistrationHeaderSchema = v.pipe(
  v.object({
    authorization: v.pipe(
      v.string(),
      v.regex(/^Bearer +[A-Za-z0-9._~+/-]+=*$/iu),
    ),
  }),
  v.transform(({ authorization }) => ({
    token: authorization.replace(/^Bearer +/iu, ''),
  })),
)

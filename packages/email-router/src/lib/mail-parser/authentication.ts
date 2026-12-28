import { parseAuthenticationResults } from '@lacspace/mail-auth'
import { Result } from '@view-router/foundation/result'
import type { Header } from 'postal-mime'

import { EmailAuthenticationError } from './errors'

export const verifyEmailAuthentication: (
  headers: Header[],
) => Result.Result<void, EmailAuthenticationError> = Result.fn({
  try: (headers: Header[]): void => {
    const header = headers.find(
      (entry) => entry.key === 'authentication-results',
    )

    if (header === undefined) {
      throw new EmailAuthenticationError('メールの認証結果がありません')
    }

    const result = parseAuthenticationResults({
      authenticationResults: [header.value],
    })

    if (result.authservId !== 'mx.cloudflare.net') {
      throw new EmailAuthenticationError('Cloudflareの認証結果を確認できません')
    }

    if (result.dmarc !== 'pass') {
      throw new EmailAuthenticationError('メールのDMARC認証に成功していません')
    }
  },
  catch: (error: unknown) =>
    error instanceof EmailAuthenticationError
      ? error
      : new EmailAuthenticationError(
          'メール認証の検証中に不明なエラーが発生しました',
          { cause: error },
        ),
})

import { Buffer } from 'node:buffer'
import { sign } from 'node:crypto'

import { dayjs } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import type { PushNotificationSender } from 'src/lib/push-notification-sender'
import {
  APNsNotificationRejectedError,
  APNsTokenExpiredError,
  PushNotificationSenderUnexpectedError,
} from 'src/lib/push-notification-sender/errors'
import * as v from 'valibot'

export type APNsClientConfig = {
  teamId: string
  keyId: string
  privateKey: string
  topic: string
  environment: string
}

type ProviderToken = {
  teamId: string
  keyId: string
  privateKey: string
  issuedAt: number
  value: string
}

let cachedToken: ProviderToken | undefined = undefined

const encode = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString('base64url')

const getProviderToken = (config: APNsClientConfig): string => {
  const issuedAt = dayjs().unix()

  if (
    cachedToken !== undefined &&
    cachedToken.teamId === config.teamId &&
    cachedToken.keyId === config.keyId &&
    cachedToken.privateKey === config.privateKey &&
    issuedAt >= cachedToken.issuedAt &&
    issuedAt - cachedToken.issuedAt < 50 * 60
  ) {
    return cachedToken.value
  }

  const header = encode({ alg: 'ES256', kid: config.keyId })
  const claims = encode({ iss: config.teamId, iat: issuedAt })
  const unsigned = `${header}.${claims}`
  const signature = sign('sha256', Buffer.from(unsigned), {
    key: config.privateKey,
    dsaEncoding: 'ieee-p1363',
  }).toString('base64url')
  const value = `${unsigned}.${signature}`

  cachedToken = {
    teamId: config.teamId,
    keyId: config.keyId,
    privateKey: config.privateKey,
    issuedAt,
    value,
  }

  return value
}

const getEndpoint = (environment: string) => {
  if (environment === 'sandbox') {
    return 'https://api.sandbox.push.apple.com'
  }
  if (environment === 'production') {
    return 'https://api.push.apple.com'
  }
  throw new PushNotificationSenderUnexpectedError('APNsの環境が不正です')
}

const getAuthorizationToken = (config: APNsClientConfig): string => {
  try {
    return getProviderToken(config)
  } catch (error: unknown) {
    throw new PushNotificationSenderUnexpectedError(
      'APNs認証トークンの生成に失敗しました',
      { cause: error },
    )
  }
}

const ErrorResponseSchema = v.object({ reason: v.string() })

export const createAPNsClient =
  (config: APNsClientConfig): PushNotificationSender =>
  async (transactionId, destination) => {
    const endpoint = getEndpoint(config.environment)

    const token = getAuthorizationToken(config)

    const response = await fetch(
      `${endpoint}/3/device/${encodeURIComponent(destination)}`,
      {
        method: 'POST',
        redirect: 'manual',
        headers: {
          authorization: `bearer ${token}`,
          'apns-topic': config.topic,
          'apns-push-type': 'alert',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          aps: {
            alert: {
              title: 'VIEWカードの利用がありました',
              body: '詳細はアプリで確認できます',
            },
            'mutable-content': 1,
            sound: 'default',
          },
          transaction_id: transactionId,
        }),
      },
    ).catch((error: unknown) => {
      throw new PushNotificationSenderUnexpectedError(
        'APNsへの通信に失敗しました',
        { cause: error },
      )
    })

    const apnsId = response.headers.get('apns-id')
    if (response.status === 200 && apnsId !== null) {
      return Result.succeed({ apnsId })
    }

    const parsed = v.safeParse(
      ErrorResponseSchema,
      await response.json().catch(() => undefined),
    )
    const cause = {
      status: response.status,
      reason: parsed.success ? parsed.output.reason : undefined,
      apnsId,
    }

    if (response.status === 410) {
      return Result.fail(
        new APNsTokenExpiredError('APNsデバイストークンが失効しました', {
          cause,
        }),
      )
    }

    if (
      response.status >= 400 &&
      response.status < 500 &&
      response.status !== 429
    ) {
      return Result.fail(
        new APNsNotificationRejectedError('APNsが通知を拒否しました', {
          cause,
        }),
      )
    }

    throw new PushNotificationSenderUnexpectedError(
      'APNsが通知を受け付けませんでした',
      { cause },
    )
  }

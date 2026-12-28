import type { Timestamp } from '@view-router/foundation/date'
import { dayjs } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'

import type { Transaction } from '../transaction'
import { createTransactionId } from '../transaction'
import type { ParsedEmail } from '.'
import {
  EmailSenderNotAllowedError,
  TransactionExtractionError,
} from './errors'

const allowedFrom = 'viewcard@mail.viewsnet.jp'

export const createTransactionFromEmail =
  (now: Timestamp) =>
  (
    mail: ParsedEmail,
  ): Result.Result<
    Transaction,
    EmailSenderNotAllowedError | TransactionExtractionError
  > => {
    if (mail.from !== allowedFrom) {
      return Result.fail(
        new EmailSenderNotAllowedError('許可されていない送信元です'),
      )
    }

    const { body } = mail
    const usedAtText =
      /^[^\S\r\n]*・[^\S\r\n]*利用日時[^\S\r\n]*[:：][^\S\r\n]*(?<usedAt>\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2})[^\S\r\n]*\r?$/mu.exec(
        body,
      )?.groups?.['usedAt']
    const amountText =
      /^[^\S\r\n]*・[^\S\r\n]*利用金額[^\S\r\n]*[:：][^\S\r\n]*(?<amount>\d+(?:,\d{3})*)[^\S\r\n]*円[^\S\r\n]*\r?$/mu.exec(
        body,
      )?.groups?.['amount']
    const merchantName =
      /^[^\S\r\n]*・[^\S\r\n]*利用加盟店[^\S\r\n]*[:：][^\S\r\n]*(?<merchantName>.+)\r?$/mu
        .exec(body)
        ?.groups?.['merchantName']?.trim()

    if (
      usedAtText === undefined ||
      amountText === undefined ||
      merchantName === undefined ||
      merchantName.length === 0
    ) {
      return Result.fail(
        new TransactionExtractionError(
          'メール本文から利用日時・利用金額・利用先を取得できません',
        ),
      )
    }

    const usedAt = dayjs.utc(usedAtText.replaceAll('/', '-').replace(' ', 'T'))
    if (
      !usedAt.isValid() ||
      usedAt.format('YYYY/MM/DD HH:mm:ss') !== usedAtText
    ) {
      return Result.fail(new TransactionExtractionError('利用日時が不正です'))
    }

    const amount = Number(amountText.replaceAll(',', ''))
    if (!Number.isSafeInteger(amount)) {
      return Result.fail(new TransactionExtractionError('利用金額が不正です'))
    }

    return Result.succeed({
      id: createTransactionId(),
      usedAt: usedAt.tz('Asia/Tokyo', true).timestamp(),
      amount,
      merchantName,
      createdAt: now,
    })
  }

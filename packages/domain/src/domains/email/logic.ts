import type { Timestamp } from '@view-router/foundation/date'
import { dayjs } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'

import type { Transaction } from '../transaction'
import { createTransactionId } from '../transaction'
import type { ParsedEmail } from '.'
import { TransactionExtractionError } from './errors'

// 仮の文面。実際の利用通知メールを確認して抽出規則を調整する。
// ご利用日時：2026/12/28 12:34
// ご利用金額：1,234円
// ご利用先：テスト店舗
export const createTransactionFromEmail =
  (now: Timestamp) =>
  (
    mail: ParsedEmail,
  ): Result.Result<Transaction, TransactionExtractionError> => {
    const { body } = mail
    const usedAtText =
      /^ご利用日時[\t ]*[:：][\t ]*(?<usedAt>\d{4}\/\d{2}\/\d{2} \d{2}:\d{2})[\t ]*\r?$/mu.exec(
        body,
      )?.groups?.['usedAt']
    const amountText =
      /^ご利用金額[\t ]*[:：][\t ]*(?<amount>\d+(?:,\d{3})*)[\t ]*円[\t ]*\r?$/mu.exec(
        body,
      )?.groups?.['amount']
    const merchantName = /^ご利用先[\t ]*[:：][\t ]*(?<merchantName>.+)\r?$/mu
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
    if (!usedAt.isValid() || usedAt.format('YYYY/MM/DD HH:mm') !== usedAtText) {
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

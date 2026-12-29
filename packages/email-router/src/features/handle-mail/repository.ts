import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { toRepositoryUnexpectedError } from '@view-router/database/lib/errors'
import { devicesTable } from '@view-router/database/tables/devices'
import { transactionsTable } from '@view-router/database/tables/transactions'
import type {
  APNsToken,
  DeviceAccessTokenHash,
  DeviceId,
  SubscribedDevice,
} from '@view-router/domain/device'
import type { Transaction } from '@view-router/domain/transaction'
import { dayjs, toDate } from '@view-router/foundation/date'
import { isNotNull } from 'drizzle-orm'

export const listAllSubscribedDevice =
  (db: DrizzleDatabase) => async (): Promise<SubscribedDevice[]> => {
    try {
      const stored = await db
        .select()
        .from(devicesTable)
        .where(isNotNull(devicesTable.apns_token))

      return stored.map((device) => ({
        id: device.id as DeviceId,
        accessTokenHash: device.access_token_hash as DeviceAccessTokenHash,
        apnsToken: device.apns_token as APNsToken,
        createdAt: dayjs(device.created_at).timestamp(),
        updatedAt: dayjs(device.updated_at).timestamp(),
      }))
    } catch (error: unknown) {
      throw toRepositoryUnexpectedError(error)
    }
  }

export const saveTransaction =
  (db: DrizzleDatabase) =>
  async (item: Transaction): Promise<Transaction> => {
    try {
      await db.insert(transactionsTable).values({
        id: item.id,
        used_at: toDate(item.usedAt),
        amount: item.amount,
        merchant_name: item.merchantName,
        created_at: toDate(item.createdAt),
      })

      return item
    } catch (error: unknown) {
      throw toRepositoryUnexpectedError(error)
    }
  }

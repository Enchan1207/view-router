import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { toRepositoryUnexpectedError } from '@view-router/database/lib/errors'
import { devicesTable } from '@view-router/database/tables/devices'
import type {
  APNsToken,
  DeviceAccessTokenHash,
  DeviceId,
  SubscribedDevice,
} from '@view-router/domain/device'
import { dayjs } from '@view-router/foundation/date'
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

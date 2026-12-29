import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { toRepositoryUnexpectedError } from '@view-router/database/lib/errors'
import { devicesTable } from '@view-router/database/tables/devices'
import type {
  APNsToken,
  Device,
  DeviceAccessTokenHash,
  DeviceId,
} from '@view-router/domain/device'
import { dayjs } from '@view-router/foundation/date'
import { eq } from 'drizzle-orm'

export const findDeviceByAccessTokenHash =
  (db: DrizzleDatabase) =>
  async (tokenHash: DeviceAccessTokenHash): Promise<Device | undefined> => {
    try {
      const stored = await db
        .select()
        .from(devicesTable)
        .where(eq(devicesTable.access_token_hash, tokenHash))
        .limit(1)
        .then((entries) => entries.at(0))

      if (stored === undefined) {
        return undefined
      }

      return {
        id: stored.id as DeviceId,
        accessTokenHash: stored.access_token_hash as DeviceAccessTokenHash,
        apnsToken: stored.apns_token as APNsToken | null,
        createdAt: dayjs(stored.created_at).timestamp(),
        updatedAt: dayjs(stored.updated_at).timestamp(),
      }
    } catch (error: unknown) {
      throw toRepositoryUnexpectedError(error)
    }
  }

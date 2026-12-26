import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { devicesTable } from '@view-router/database/tables/devices'
import type { Device } from '@view-router/domain/device'
import { toDate } from '@view-router/foundation/date'
import { eq } from 'drizzle-orm'
import { RepositoryUnexpectedError } from 'src/lib/errors/repository'
import { toRepositoryUnexpectedError } from 'src/repositories/error'

export const saveAPNsToken =
  (db: DrizzleDatabase) =>
  async (device: Device): Promise<Device> => {
    try {
      const updated = await db
        .update(devicesTable)
        .set({
          apns_token: device.apnsToken,
          updated_at: toDate(device.updatedAt),
        })
        .where(eq(devicesTable.id, device.id))
        .returning({ id: devicesTable.id })

      if (updated.length === 0) {
        throw new RepositoryUnexpectedError(
          'APNsトークンの更新対象デバイスが見つかりません',
          { cause: { id: device.id } },
        )
      }

      return device
    } catch (error: unknown) {
      throw toRepositoryUnexpectedError(error)
    }
  }

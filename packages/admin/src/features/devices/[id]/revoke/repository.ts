import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { toRepositoryUnexpectedError } from '@view-router/database/lib/errors'
import { devicesTable } from '@view-router/database/tables/devices'
import type { DeviceId } from '@view-router/domain/device'
import { Result } from '@view-router/foundation/result'
import { eq } from 'drizzle-orm'

import { DeviceNotFoundError } from './errors'

export const deleteDevice =
  (db: DrizzleDatabase) =>
  async (id: DeviceId): Result.ResultAsync<DeviceId, DeviceNotFoundError> => {
    try {
      const rows = await db
        .delete(devicesTable)
        .where(eq(devicesTable.id, id))
        .returning({ id: devicesTable.id })

      if (rows.length === 0) {
        return Result.fail(
          new DeviceNotFoundError('デバイスが見つかりません', {
            cause: { id },
          }),
        )
      }

      return Result.succeed(id)
    } catch (error: unknown) {
      throw toRepositoryUnexpectedError(error)
    }
  }

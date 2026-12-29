import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { devicesTable } from '@view-router/database/tables/devices'
import type { DeviceId } from '@view-router/domain/device'
import { eq } from 'drizzle-orm'
import { toRepositoryUnexpectedError } from 'src/lib/errors/repository'

export const deleteDevice =
  (db: DrizzleDatabase) =>
  async (id: DeviceId): Promise<boolean> => {
    try {
      const rows = await db
        .delete(devicesTable)
        .where(eq(devicesTable.id, id))
        .returning({ id: devicesTable.id })

      return rows.length > 0
    } catch (error: unknown) {
      throw toRepositoryUnexpectedError(error)
    }
  }

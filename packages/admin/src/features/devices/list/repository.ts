import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { toRepositoryUnexpectedError } from '@view-router/database/lib/errors'
import { devicesTable } from '@view-router/database/tables/devices'
import type { DeviceId } from '@view-router/domain/device'
import type { Timestamp } from '@view-router/foundation/date'
import { dayjs } from '@view-router/foundation/date'
import { desc, sql } from 'drizzle-orm'

type DeviceRow = {
  id: string
  subscribed: number
  created_at: Date
  updated_at: Date
}

type DeviceSummary = {
  id: DeviceId
  subscribed: boolean
  createdAt: Timestamp
  updatedAt: Timestamp
}

const toDeviceSummary = (row: DeviceRow): DeviceSummary => ({
  id: row.id as DeviceId,
  subscribed: row.subscribed === 1,
  createdAt: dayjs(row.created_at).timestamp(),
  updatedAt: dayjs(row.updated_at).timestamp(),
})

export const listDevices =
  (db: DrizzleDatabase) => async (): Promise<DeviceSummary[]> => {
    try {
      const rows = await db
        .select({
          id: devicesTable.id,
          subscribed: sql<number>`${devicesTable.apns_token} IS NOT NULL`,
          created_at: devicesTable.created_at,
          updated_at: devicesTable.updated_at,
        })
        .from(devicesTable)
        .orderBy(desc(devicesTable.created_at), desc(devicesTable.id))

      return rows.map(toDeviceSummary)
    } catch (error: unknown) {
      throw toRepositoryUnexpectedError(error)
    }
  }

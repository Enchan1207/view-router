import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { toRepositoryUnexpectedError } from '@view-router/database/lib/errors'
import { deviceRegistrationsTable } from '@view-router/database/tables/device-registrations'
import { devicesTable } from '@view-router/database/tables/devices'
import type { DeviceId } from '@view-router/domain/device'
import type {
  DeviceRegistrationCode,
  DeviceRegistrationId,
} from '@view-router/domain/device-registration'
import type { Timestamp } from '@view-router/foundation/date'
import { dayjs } from '@view-router/foundation/date'
import { desc, sql } from 'drizzle-orm'

type DeviceRow = {
  id: string
  subscribed: number
  created_at: Date
  updated_at: Date
}

type RegistrationRow = {
  id: string
  code: string
  state: 'pending' | 'approved' | 'consumed'
  created_at: Date
  expires_at: Date
}

type DeviceSummary = {
  id: DeviceId
  subscribed: boolean
  createdAt: Timestamp
  updatedAt: Timestamp
}

type RegistrationSummary = {
  id: DeviceRegistrationId
  code: DeviceRegistrationCode
  state: 'pending' | 'approved' | 'consumed'
  createdAt: Timestamp
  expiresAt: Timestamp
}

const toDeviceSummary = (row: DeviceRow): DeviceSummary => ({
  id: row.id as DeviceId,
  subscribed: row.subscribed === 1,
  createdAt: dayjs(row.created_at).timestamp(),
  updatedAt: dayjs(row.updated_at).timestamp(),
})

const toRegistrationSummary = (row: RegistrationRow): RegistrationSummary => ({
  id: row.id as DeviceRegistrationId,
  code: row.code as DeviceRegistrationCode,
  state: row.state,
  createdAt: dayjs(row.created_at).timestamp(),
  expiresAt: dayjs(row.expires_at).timestamp(),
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

export const listRegistrations =
  (db: DrizzleDatabase) => async (): Promise<RegistrationSummary[]> => {
    try {
      const rows = await db
        .select({
          id: deviceRegistrationsTable.id,
          code: deviceRegistrationsTable.code,
          state: deviceRegistrationsTable.state,
          created_at: deviceRegistrationsTable.created_at,
          expires_at: deviceRegistrationsTable.expires_at,
        })
        .from(deviceRegistrationsTable)
        .orderBy(
          desc(deviceRegistrationsTable.created_at),
          desc(deviceRegistrationsTable.id),
        )

      return rows.map(toRegistrationSummary)
    } catch (error: unknown) {
      throw toRepositoryUnexpectedError(error)
    }
  }

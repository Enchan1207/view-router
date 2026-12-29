import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { deviceRegistrationsTable } from '@view-router/database/tables/device-registrations'
import { devicesTable } from '@view-router/database/tables/devices'
import type { DeviceId } from '@view-router/domain/device'
import type {
  DeviceRegistrationCode,
  DeviceRegistrationId,
} from '@view-router/domain/device-registration'
import { dayjs } from '@view-router/foundation/date'
import { desc, sql } from 'drizzle-orm'
import { toRepositoryUnexpectedError } from 'src/lib/errors/repository'

export const listDevices = (db: DrizzleDatabase) => async () => {
  try {
    const rows = await db
      .select({
        id: devicesTable.id,
        subscribed: sql<number>`${devicesTable.apns_token} IS NOT NULL`,
        createdAt: devicesTable.created_at,
        updatedAt: devicesTable.updated_at,
      })
      .from(devicesTable)
      .orderBy(desc(devicesTable.created_at), desc(devicesTable.id))

    return rows.map((row) => ({
      id: row.id as DeviceId,
      subscribed: row.subscribed === 1,
      createdAt: dayjs(row.createdAt).timestamp(),
      updatedAt: dayjs(row.updatedAt).timestamp(),
    }))
  } catch (error: unknown) {
    throw toRepositoryUnexpectedError(error)
  }
}

export const listRegistrations = (db: DrizzleDatabase) => async () => {
  try {
    const rows = await db
      .select({
        id: deviceRegistrationsTable.id,
        code: deviceRegistrationsTable.code,
        state: deviceRegistrationsTable.state,
        createdAt: deviceRegistrationsTable.created_at,
        expiresAt: deviceRegistrationsTable.expires_at,
      })
      .from(deviceRegistrationsTable)
      .orderBy(
        desc(deviceRegistrationsTable.created_at),
        desc(deviceRegistrationsTable.id),
      )

    return rows.map((row) => ({
      id: row.id as DeviceRegistrationId,
      code: row.code as DeviceRegistrationCode,
      state: row.state,
      createdAt: dayjs(row.createdAt).timestamp(),
      expiresAt: dayjs(row.expiresAt).timestamp(),
    }))
  } catch (error: unknown) {
    throw toRepositoryUnexpectedError(error)
  }
}

import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { toRepositoryUnexpectedError } from '@view-router/database/lib/errors'
import { deviceRegistrationsTable } from '@view-router/database/tables/device-registrations'
import type {
  ApprovedDeviceRegistration,
  DeviceRegistration,
  DeviceRegistrationCode,
  DeviceRegistrationId,
  DeviceRegistrationTokenHash,
} from '@view-router/domain/device-registration'
import { dayjs, toDate } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import { and, eq, gt } from 'drizzle-orm'

import {
  DeviceRegistrationApprovalConflictError,
  DeviceRegistrationNotFoundError,
} from './errors'

type Row = typeof deviceRegistrationsTable.$inferSelect

const toDeviceRegistration = (row: Row): DeviceRegistration => ({
  id: row.id as DeviceRegistrationId,
  state: row.state,
  code: row.code as DeviceRegistrationCode,
  tokenHash: row.token_hash as DeviceRegistrationTokenHash,
  createdAt: dayjs(row.created_at).timestamp(),
  updatedAt: dayjs(row.updated_at).timestamp(),
  expiresAt: dayjs(row.expires_at).timestamp(),
})

export const findRegistration =
  (db: DrizzleDatabase) =>
  async (
    id: DeviceRegistrationId,
  ): Result.ResultAsync<
    DeviceRegistration,
    DeviceRegistrationNotFoundError
  > => {
    try {
      const rows = await db
        .select()
        .from(deviceRegistrationsTable)
        .where(eq(deviceRegistrationsTable.id, id))
        .limit(1)
      const row = rows.at(0)

      if (row === undefined) {
        return Result.fail(
          new DeviceRegistrationNotFoundError('登録が見つかりません', {
            cause: { id },
          }),
        )
      }

      return Result.succeed(toDeviceRegistration(row))
    } catch (error: unknown) {
      throw toRepositoryUnexpectedError(error)
    }
  }

export const updateRegistration =
  (db: DrizzleDatabase) =>
  async (
    registration: ApprovedDeviceRegistration,
  ): Result.ResultAsync<
    ApprovedDeviceRegistration,
    DeviceRegistrationApprovalConflictError
  > => {
    try {
      const updatedAt = toDate(registration.updatedAt)
      const rows = await db
        .update(deviceRegistrationsTable)
        .set({ state: registration.state, updated_at: updatedAt })
        .where(
          and(
            eq(deviceRegistrationsTable.id, registration.id),
            eq(deviceRegistrationsTable.state, 'pending'),
            gt(deviceRegistrationsTable.expires_at, updatedAt),
          ),
        )
        .returning({ id: deviceRegistrationsTable.id })

      if (rows.length === 0) {
        return Result.fail(
          new DeviceRegistrationApprovalConflictError(
            '登録の承認処理が競合しました',
            { id: registration.id },
          ),
        )
      }

      return Result.succeed(registration)
    } catch (error: unknown) {
      throw toRepositoryUnexpectedError(error)
    }
  }

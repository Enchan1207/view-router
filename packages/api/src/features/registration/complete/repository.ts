import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { deviceRegistrationsTable } from '@view-router/database/tables/device-registrations'
import { devicesTable } from '@view-router/database/tables/devices'
import type { Device } from '@view-router/domain/device'
import type { ConsumedDeviceRegistration } from '@view-router/domain/device-registration'
import { toDate } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import { and, eq, gt, inArray, sql } from 'drizzle-orm'

import { DeviceRegistrationCompletionConflictError } from './errors'

export const commitDeviceRegistration =
  (db: DrizzleDatabase) =>
  async (input: {
    registration: ConsumedDeviceRegistration
    device: Device
  }): Result.ResultAsync<
    [ConsumedDeviceRegistration, Device],
    DeviceRegistrationCompletionConflictError
  > => {
    const { registration, device } = input
    const canConsume = and(
      eq(deviceRegistrationsTable.id, registration.id),
      inArray(deviceRegistrationsTable.state, ['pending', 'approved']),
      gt(deviceRegistrationsTable.expires_at, toDate(registration.updatedAt)),
    )

    // 消費前の状態を参照するため、条件付きINSERTをUPDATEより先に実行する
    const [, consumed] = await db.batch([
      db.insert(devicesTable).select(
        db
          .select({
            id: sql`${device.id}`.as('id'),
            created_at: sql`${device.createdAt}`.as('created_at'),
          })
          .from(deviceRegistrationsTable)
          .where(canConsume),
      ),
      db
        .update(deviceRegistrationsTable)
        .set({
          state: registration.state,
          updated_at: toDate(registration.updatedAt),
        })
        .where(canConsume)
        .returning({ id: deviceRegistrationsTable.id }),
    ])

    if (consumed.length === 0) {
      return Result.fail(
        new DeviceRegistrationCompletionConflictError(
          'デバイス登録の完了処理が競合しました',
          { id: registration.id },
        ),
      )
    }

    return Result.succeed([registration, device])
  }

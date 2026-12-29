import type { DrizzleDatabase } from '@view-router/database/lib/drizzle'
import { toRepositoryUnexpectedError } from '@view-router/database/lib/errors'
import { deviceRegistrationsTable } from '@view-router/database/tables/device-registrations'
import { devicesTable } from '@view-router/database/tables/devices'
import type { Device } from '@view-router/domain/device'
import type {
  ApprovedDeviceRegistration,
  ConsumedDeviceRegistration,
} from '@view-router/domain/device-registration'
import type { Timestamp } from '@view-router/foundation/date'
import { toDate } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'
import { and, eq, gt, sql } from 'drizzle-orm'

import { DeviceRegistrationCompletionConflictError } from './errors'

export const commitDeviceRegistration =
  (db: DrizzleDatabase) =>
  async (props: {
    registration: ApprovedDeviceRegistration
    device: Device
    now: Timestamp
  }): Result.ResultAsync<
    [ConsumedDeviceRegistration, Device],
    DeviceRegistrationCompletionConflictError
  > => {
    try {
      const { registration, device, now } = props

      const canConsume = and(
        eq(deviceRegistrationsTable.id, registration.id),
        eq(deviceRegistrationsTable.state, 'approved'),
        gt(deviceRegistrationsTable.expires_at, toDate(now)),
      )

      // 消費前の状態を参照するため、条件付きINSERTをUPDATEより先に実行する
      const [, consumed] = await db.batch([
        db.insert(devicesTable).select(
          db
            .select({
              id: sql`${device.id}`.as('id'),
              access_token_hash: sql`${device.accessTokenHash}`.as(
                'access_token_hash',
              ),
              apns_token: sql`${device.apnsToken}`.as('apns_token'),
              created_at: sql`${device.createdAt}`.as('created_at'),
              updated_at: sql`${device.updatedAt}`.as('updated_at'),
            })
            .from(deviceRegistrationsTable)
            .where(canConsume),
        ),
        db
          .update(deviceRegistrationsTable)
          .set({
            state: 'consumed',
            updated_at: toDate(now),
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

      const consumedRegistration: ConsumedDeviceRegistration = {
        ...registration,
        state: 'consumed',
        updatedAt: now,
      }

      return Result.succeed([consumedRegistration, device])
    } catch (error: unknown) {
      throw toRepositoryUnexpectedError(error)
    }
  }

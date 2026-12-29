import type { Timestamp } from '@view-router/foundation/date'
import { dayjs } from '@view-router/foundation/date'

export const formatTimestamp = (timestamp: Timestamp): string =>
  dayjs(timestamp).tz('Asia/Tokyo').format('YYYY/MM/DD HH:mm:ss')

export const formatExpiration = (
  expiresAt: Timestamp,
  now: Timestamp,
): string => dayjs(expiresAt).from(dayjs(now))

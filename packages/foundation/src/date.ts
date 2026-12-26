// oxlint-disable-next-line import/no-unassigned-import
import 'dayjs/locale/ja.js'

import dayjs from 'dayjs'
import isLeapYear from 'dayjs/plugin/isLeapYear.js'
import relativeTime from 'dayjs/plugin/relativeTime.js'
import timezone from 'dayjs/plugin/timezone.js'
import utc from 'dayjs/plugin/utc.js'
import * as v from 'valibot'

export const TimestampSchema = v.pipe(
  v.number(),
  v.integer(),
  v.minValue(0),
  v.maxValue(253402268399999),
  v.brand('timestamp'),
)

export type Timestamp = v.InferOutput<typeof TimestampSchema>

declare module 'dayjs' {
  interface Dayjs {
    timestamp: () => Timestamp
  }
}

dayjs.extend(utc)
dayjs.extend(timezone)
dayjs.extend(isLeapYear)
dayjs.extend(relativeTime)

const readTimestamp = function readTimestamp(this: dayjs.Dayjs): Timestamp {
  return this.valueOf() as Timestamp
}

dayjs.extend((_option, DayjsClass) => {
  DayjsClass.prototype.timestamp = readTimestamp
})

dayjs.locale('ja')

export const fromTimestamp = (timestamp: Timestamp): dayjs.Dayjs =>
  dayjs(v.parse(TimestampSchema, timestamp))

export const toDate = (timestamp: Timestamp): Date =>
  fromTimestamp(timestamp).toDate()

export { default as dayjs } from 'dayjs'

// alias
export type { Dayjs } from 'dayjs'

// oxlint-disable-next-line import/no-unassigned-import
import 'dayjs/locale/ja.js'

import dayjs from 'dayjs'
import isLeapYear from 'dayjs/plugin/isLeapYear.js'
import relativeTime from 'dayjs/plugin/relativeTime.js'
import timezone from 'dayjs/plugin/timezone.js'
import utc from 'dayjs/plugin/utc.js'
import * as v from 'valibot'

import { FoundationError } from './error'
import { Result } from './result'

export const TimestampSchema = v.pipe(
  v.number(),
  v.integer(),
  v.minValue(0),
  v.maxValue(253402268399999),
  v.brand('timestamp'),
)

export type Timestamp = v.InferOutput<typeof TimestampSchema>

export class InvalidDateError extends FoundationError {
  public readonly code = 'foundation.date.invalid_iso_date'

  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'InvalidDateError'
  }
}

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

const IsoDateStringSchema = v.pipe(
  v.string(),
  v.regex(/^\d{4}-\d{2}-\d{2}$/u),
  v.check((value) => {
    const date = dayjs.utc(`${value}T00:00:00Z`)
    return date.isValid() && date.format('YYYY-MM-DD') === value
  }),
)

export const fromIsoDateString: (
  value: string,
  timeZone: string,
) => Result.Result<dayjs.Dayjs, InvalidDateError> = Result.fn({
  try: (value: string, timeZone: string) =>
    dayjs.tz(v.parse(IsoDateStringSchema, value), timeZone),
  catch: (error: unknown) =>
    new InvalidDateError('日付を解釈できません', { cause: error }),
})

export { default as dayjs } from 'dayjs'

// alias
export type { Dayjs } from 'dayjs'

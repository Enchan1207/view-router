export const isDateRangeInvalid = (from: string, to: string) =>
  from !== '' && to !== '' && from > to

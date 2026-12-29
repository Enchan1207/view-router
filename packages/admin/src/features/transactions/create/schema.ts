import * as v from 'valibot'

export const CreateTransactionFormSchema = v.object({
  merchantName: v.pipe(v.string(), v.trim(), v.minLength(1)),
  amount: v.pipe(
    v.string(),
    v.regex(/^\d+$/u),
    v.transform(Number),
    v.integer(),
    v.minValue(0),
    v.maxValue(Number.MAX_SAFE_INTEGER),
  ),
})

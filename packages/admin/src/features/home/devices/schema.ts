import * as v from 'valibot'

const SummarizeDevicesResponseSchema = v.object({
  total: v.number(),
  unsubscribed: v.number(),
})

export type SummarizeDevicesResponse = v.InferOutput<
  typeof SummarizeDevicesResponseSchema
>

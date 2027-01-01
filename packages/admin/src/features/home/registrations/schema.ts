import * as v from 'valibot'

const SummarizeRegistrationsResponseSchema = v.object({
  pending: v.number(),
})

export type SummarizeRegistrationsResponse = v.InferOutput<
  typeof SummarizeRegistrationsResponseSchema
>

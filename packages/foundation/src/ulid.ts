import { ulid as ulidBase } from 'ulid'
import * as v from 'valibot'

export const UlidSchema = v.pipe(v.string(), v.ulid(), v.brand('ulid'))

export type Ulid = v.InferOutput<typeof UlidSchema>

export const ulid = () => ulidBase() as Ulid

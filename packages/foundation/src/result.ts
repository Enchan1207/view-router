import { Result as BaseResult } from '@praha/byethrow'

/**
 * Resultチェーンの正常系にPromiseを接続する
 * @description Resultチェーンを綺麗に書くための、 `Result.fn({ safe: true })` のwrapper。
 */
const andThenPromise =
  <T, U>(fn: (value: T) => Promise<U>) =>
  <E>(
    result: BaseResult.ResultMaybeAsync<T, E>,
  ): BaseResult.ResultAsync<U, E> =>
    Promise.resolve(result).then(
      BaseResult.andThen(BaseResult.fn({ try: fn, safe: true })),
    )

// oxlint-disable-next-line eslint/no-redeclare
export const Result: typeof BaseResult & {
  andThenPromise: typeof andThenPromise
} = {
  ...BaseResult,
  andThenPromise,
}

// oxlint-disable-next-line typescript/no-namespace
export namespace Result {
  export type Result<T, E> = BaseResult.Result<T, E>

  export type ResultAsync<T, E> = BaseResult.ResultAsync<T, E>

  export type ResultMaybeAsync<T, E> = BaseResult.ResultMaybeAsync<T, E>

  export type InferSuccess<T> = BaseResult.InferSuccess<T>
}

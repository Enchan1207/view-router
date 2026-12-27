import { DrizzleQueryError } from 'drizzle-orm'
import { match, P } from 'ts-pattern'

// oxlint-disable-next-line no-restricted-globals
abstract class RepositoryError extends Error {
  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'RepositoryError'
  }
}

export class RepositoryUnexpectedError extends RepositoryError {
  public constructor(message?: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'RepositoryUnexpectedError'
  }
}

export const toRepositoryUnexpectedError = (
  error: unknown,
): RepositoryUnexpectedError =>
  match(error)
    .with(
      P.instanceOf(RepositoryUnexpectedError),
      (repositoryError) => repositoryError,
    )
    .with(
      P.instanceOf(DrizzleQueryError),
      (drizzleError) =>
        new RepositoryUnexpectedError(
          'Repositoryレイヤの処理中にDrizzleで予期せぬエラーが発生しました',
          {
            cause: {
              name: 'DrizzleQueryError',
              query: drizzleError.query,
            },
          },
        ),
    )
    .otherwise(
      (otherError) =>
        new RepositoryUnexpectedError(
          'Repositoryレイヤの処理中に予期せぬエラーが発生しました',
          {
            cause: otherError,
          },
        ),
    )

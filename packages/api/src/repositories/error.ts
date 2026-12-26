import { DrizzleQueryError } from 'drizzle-orm'
import { RepositoryUnexpectedError } from 'src/lib/errors/repository'
import { match, P } from 'ts-pattern'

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

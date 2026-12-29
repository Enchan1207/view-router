import type { Timestamp } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'

// MARK: step types

export type CleanupRegistrationsCommand = {
  // this workflow has no input
  context: {
    now: Timestamp
  }
}

type ExpiredRegistrationsDeleted = {
  input: {
    count: number
  }
  context: {
    now: Timestamp
  }
}

export type RegistrationsCleanedUpEvent = {
  count: number
}

// MARK: effects

type Effects = {
  deleteExpiredRegistrations: (now: Timestamp) => Promise<number>
}

// MARK: definitions

const deleteExpiredRegistrations =
  (effects: Effects) =>
  async (
    command: CleanupRegistrationsCommand,
  ): Promise<ExpiredRegistrationsDeleted> => ({
    input: {
      count: await effects.deleteExpiredRegistrations(command.context.now),
    },
    context: command.context,
  })

const createEvent = (
  command: ExpiredRegistrationsDeleted,
): RegistrationsCleanedUpEvent => ({
  count: command.input.count,
})

export const createCleanupRegistrationsWorkflow =
  (effects: Effects) =>
  (
    command: CleanupRegistrationsCommand,
  ): Result.ResultAsync<RegistrationsCleanedUpEvent, never> =>
    Result.pipe(
      Result.succeed(command),
      Result.andThenPromise(deleteExpiredRegistrations(effects)),
      Result.map(createEvent),
    )

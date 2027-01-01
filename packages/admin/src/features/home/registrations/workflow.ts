import type { Timestamp } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'

// MARK: step types

export type SummarizeRegistrationsCommand = {
  // this workflow has no input
  context: {
    now: Timestamp
  }
}

type RegistrationsCounted = {
  input: {
    pendingCount: number
  }
}

export type RegistrationsSummarizedEvent = {
  pendingCount: number
}

// MARK: effects

type Effects = {
  countPendingRegistrations: (now: Timestamp) => Promise<number>
}

// MARK: definitions

const countPendingRegistrations =
  (effects: Effects) =>
  async (
    command: SummarizeRegistrationsCommand,
  ): Promise<RegistrationsCounted> => ({
    input: {
      pendingCount: await effects.countPendingRegistrations(
        command.context.now,
      ),
    },
  })

const createEvent = (
  command: RegistrationsCounted,
): RegistrationsSummarizedEvent => ({
  pendingCount: command.input.pendingCount,
})

export const createSummarizeRegistrationsWorkflow =
  (effects: Effects) =>
  (
    command: SummarizeRegistrationsCommand,
  ): Result.ResultAsync<RegistrationsSummarizedEvent, never> =>
    Result.pipe(
      Result.succeed(command),
      Result.andThenPromise(countPendingRegistrations(effects)),
      Result.map(createEvent),
    )

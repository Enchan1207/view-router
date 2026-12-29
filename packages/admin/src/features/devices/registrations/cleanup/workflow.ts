import type { Timestamp } from '@view-router/foundation/date'

type Effects = {
  deleteExpiredRegistrations: (now: Timestamp) => Promise<number>
}

export const createCleanupRegistrationsWorkflow =
  (effects: Effects) => async (command: { context: { now: Timestamp } }) => ({
    count: await effects.deleteExpiredRegistrations(command.context.now),
  })

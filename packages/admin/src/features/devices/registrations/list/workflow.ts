import type {
  DeviceRegistrationCode,
  DeviceRegistrationId,
} from '@view-router/domain/device-registration'
import type { Timestamp } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'

// MARK: step types

export type ListRegistrationsCommand = {
  input: {
    pendingOnly: boolean
  }
  context: {
    now: Timestamp
  }
}

type RegistrationListEntry = {
  id: DeviceRegistrationId
  code: DeviceRegistrationCode
  state: 'pending' | 'approved' | 'consumed'
  createdAt: Timestamp
  expiresAt: Timestamp
}

type RegistrationsListed = {
  input: {
    registrations: RegistrationListEntry[]
  }
  context: {
    now: Timestamp
  }
}

type RegistrationSummary = {
  id: DeviceRegistrationId
  code: DeviceRegistrationCode
  state: 'pending' | 'approved' | 'consumed' | 'expired'
  createdAt: Timestamp
  expiresAt: Timestamp
  expired: boolean
}

export type ListRegistrationsEvent = {
  registrations: RegistrationSummary[]
}

// MARK: effects

type Effects = {
  listRegistrations: (query: {
    pendingOnly: boolean
    now: Timestamp
  }) => Promise<RegistrationListEntry[]>
}

// MARK: definitions

const listRegistrations =
  (effects: Effects) =>
  async (command: ListRegistrationsCommand): Promise<RegistrationsListed> => {
    const registrations = await effects.listRegistrations({
      pendingOnly: command.input.pendingOnly,
      now: command.context.now,
    })

    return {
      input: { registrations },
      context: command.context,
    }
  }

const toRegistrationSummary = (
  registration: RegistrationListEntry,
  now: Timestamp,
): RegistrationSummary => {
  const expired = registration.expiresAt <= now
  const state =
    registration.state !== 'consumed' && expired
      ? 'expired'
      : registration.state

  return {
    id: registration.id,
    code: registration.code,
    state,
    createdAt: registration.createdAt,
    expiresAt: registration.expiresAt,
    expired,
  }
}

const createEvent = (command: RegistrationsListed): ListRegistrationsEvent => ({
  registrations: command.input.registrations.map((registration) =>
    toRegistrationSummary(registration, command.context.now),
  ),
})

export const createListRegistrationsWorkflow =
  (effects: Effects) =>
  (
    command: ListRegistrationsCommand,
  ): Result.ResultAsync<ListRegistrationsEvent, never> =>
    Result.pipe(
      Result.succeed(command),
      Result.andThenPromise(listRegistrations(effects)),
      Result.map(createEvent),
    )

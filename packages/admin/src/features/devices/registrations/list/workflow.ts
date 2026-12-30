import type {
  DeviceRegistrationCode,
  DeviceRegistrationId,
} from '@view-router/domain/device-registration'
import type { Timestamp } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'

// MARK: step types

// this workflow has no command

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
}

export type ListRegistrationsEvent = {
  registrations: RegistrationListEntry[]
}

// MARK: effects

type Effects = {
  listRegistrations: () => Promise<RegistrationListEntry[]>
}

// MARK: definitions

const listRegistrations =
  (effects: Effects) => async (): Promise<RegistrationsListed> => {
    const registrations = await effects.listRegistrations()

    return {
      input: { registrations },
    }
  }

const createEvent = (command: RegistrationsListed): ListRegistrationsEvent => ({
  registrations: command.input.registrations,
})

export const createListRegistrationsWorkflow =
  (effects: Effects) => (): Result.ResultAsync<ListRegistrationsEvent, never> =>
    Result.pipe(
      Result.succeed(undefined),
      Result.andThenPromise(listRegistrations(effects)),
      Result.map(createEvent),
    )

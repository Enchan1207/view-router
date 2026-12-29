import type { DeviceId } from '@view-router/domain/device'
import type {
  DeviceRegistrationCode,
  DeviceRegistrationId,
} from '@view-router/domain/device-registration'
import type { Timestamp } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'

// MARK: step types

type DeviceSummary = {
  id: DeviceId
  subscribed: boolean
  createdAt: Timestamp
  updatedAt: Timestamp
}

type RegistrationSummary = {
  id: DeviceRegistrationId
  code: DeviceRegistrationCode
  state: 'pending' | 'approved' | 'consumed'
  createdAt: Timestamp
  expiresAt: Timestamp
}

type RegistrationStatus = RegistrationSummary & { expired: boolean }

export type ListDevicesCommand = {
  // this workflow has no input
  context: {
    now: Timestamp
  }
}

type DevicesListed = {
  input: {
    devices: DeviceSummary[]
    registrations: RegistrationSummary[]
  }
  context: {
    now: Timestamp
  }
}

type RegistrationStatusesResolved = {
  input: {
    devices: DeviceSummary[]
    registrations: RegistrationStatus[]
  }
  context: {
    now: Timestamp
  }
}

export type ListDevicesEvent = {
  devices: DeviceSummary[]
  registrations: RegistrationStatus[]
}

// MARK: effects

type Effects = {
  listDevices: () => Promise<DeviceSummary[]>
  listRegistrations: () => Promise<RegistrationSummary[]>
}

// MARK: definitions

const listDevicesAndRegistrations =
  (effects: Effects) =>
  async (command: ListDevicesCommand): Promise<DevicesListed> => {
    const [devices, registrations] = await Promise.all([
      effects.listDevices(),
      effects.listRegistrations(),
    ])

    return {
      input: { devices, registrations },
      context: command.context,
    }
  }

const resolveRegistrationStatuses = (
  command: DevicesListed,
): RegistrationStatusesResolved => ({
  input: {
    devices: command.input.devices,
    registrations: command.input.registrations.map((registration) => ({
      id: registration.id,
      code: registration.code,
      state: registration.state,
      createdAt: registration.createdAt,
      expiresAt: registration.expiresAt,
      expired: registration.expiresAt <= command.context.now,
    })),
  },
  context: command.context,
})

const createEvent = (
  command: RegistrationStatusesResolved,
): ListDevicesEvent => ({
  devices: command.input.devices,
  registrations: command.input.registrations,
})

export const createListDevicesWorkflow =
  (effects: Effects) =>
  (command: ListDevicesCommand): Result.ResultAsync<ListDevicesEvent, never> =>
    Result.pipe(
      Result.succeed(command),
      Result.andThenPromise(listDevicesAndRegistrations(effects)),
      Result.map(resolveRegistrationStatuses),
      Result.map(createEvent),
    )

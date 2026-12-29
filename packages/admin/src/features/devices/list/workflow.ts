import type { DeviceId } from '@view-router/domain/device'
import type {
  DeviceRegistrationCode,
  DeviceRegistrationId,
} from '@view-router/domain/device-registration'
import type { Timestamp } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'

// MARK: step types

// this workflow has no command

type DeviceListEntry = {
  id: DeviceId
  subscribed: boolean
  createdAt: Timestamp
  updatedAt: Timestamp
}

type RegistrationListEntry = {
  id: DeviceRegistrationId
  code: DeviceRegistrationCode
  state: 'pending' | 'approved' | 'consumed'
  createdAt: Timestamp
  expiresAt: Timestamp
}

type DevicesListed = {
  input: {
    devices: DeviceListEntry[]
    registrations: RegistrationListEntry[]
  }
}

export type ListDevicesEvent = {
  devices: DeviceListEntry[]
  registrations: RegistrationListEntry[]
}

// MARK: effects

type Effects = {
  listDevices: () => Promise<DeviceListEntry[]>
  listRegistrations: () => Promise<RegistrationListEntry[]>
}

// MARK: definitions

const listDevicesAndRegistrations =
  (effects: Effects) => async (): Promise<DevicesListed> => {
    const [devices, registrations] = await Promise.all([
      effects.listDevices(),
      effects.listRegistrations(),
    ])

    return {
      input: { devices, registrations },
    }
  }

const createEvent = (command: DevicesListed): ListDevicesEvent => ({
  devices: command.input.devices,
  registrations: command.input.registrations,
})

export const createListDevicesWorkflow =
  (effects: Effects) => (): Result.ResultAsync<ListDevicesEvent, never> =>
    Result.pipe(
      Result.succeed(undefined),
      Result.andThenPromise(listDevicesAndRegistrations(effects)),
      Result.map(createEvent),
    )

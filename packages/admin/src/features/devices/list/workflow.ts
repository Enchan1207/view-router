import type { DeviceId } from '@view-router/domain/device'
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

type DevicesListed = {
  input: {
    devices: DeviceListEntry[]
  }
}

export type ListDevicesEvent = {
  devices: DeviceListEntry[]
}

// MARK: effects

type Effects = {
  listDevices: () => Promise<DeviceListEntry[]>
}

// MARK: definitions

const listDevices = (effects: Effects) => async (): Promise<DevicesListed> => {
  const devices = await effects.listDevices()

  return {
    input: { devices },
  }
}

const createEvent = (command: DevicesListed): ListDevicesEvent => ({
  devices: command.input.devices,
})

export const createListDevicesWorkflow =
  (effects: Effects) => (): Result.ResultAsync<ListDevicesEvent, never> =>
    Result.pipe(
      Result.succeed(undefined),
      Result.andThenPromise(listDevices(effects)),
      Result.map(createEvent),
    )

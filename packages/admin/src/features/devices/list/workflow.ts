import type { DeviceId } from '@view-router/domain/device'
import type { Timestamp } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'

// MARK: step types

export type ListDevicesCommand = {
  input: {
    subscribed: boolean | undefined
  }
  // this workflow has no context
}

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
  listDevices: (query: {
    subscribed: boolean | undefined
  }) => Promise<DeviceListEntry[]>
}

// MARK: definitions

const listDevices =
  (effects: Effects) =>
  async (command: ListDevicesCommand): Promise<DevicesListed> => {
    const devices = await effects.listDevices({
      subscribed: command.input.subscribed,
    })

    return {
      input: { devices },
    }
  }

const createEvent = (command: DevicesListed): ListDevicesEvent => ({
  devices: command.input.devices,
})

export const createListDevicesWorkflow =
  (effects: Effects) =>
  (command: ListDevicesCommand): Result.ResultAsync<ListDevicesEvent, never> =>
    Result.pipe(
      Result.succeed(command),
      Result.andThenPromise(listDevices(effects)),
      Result.map(createEvent),
    )

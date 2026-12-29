import type { DeviceId } from '@view-router/domain/device'
import type { DeviceRegistration } from '@view-router/domain/device-registration'
import type { Timestamp } from '@view-router/foundation/date'

type DeviceSummary = {
  id: DeviceId
  subscribed: boolean
  createdAt: Timestamp
  updatedAt: Timestamp
}

type RegistrationSummary = Pick<
  DeviceRegistration,
  'id' | 'code' | 'state' | 'createdAt' | 'expiresAt'
>

export type ListDevicesEvent = {
  devices: DeviceSummary[]
  registrations: (RegistrationSummary & { expired: boolean })[]
}

type Effects = {
  listDevices: () => Promise<DeviceSummary[]>
  listRegistrations: () => Promise<RegistrationSummary[]>
}

export const createListDevicesWorkflow =
  (effects: Effects) =>
  async (command: {
    context: { now: Timestamp }
  }): Promise<ListDevicesEvent> => {
    const [devices, registrations] = await Promise.all([
      effects.listDevices(),
      effects.listRegistrations(),
    ])

    return {
      devices,
      registrations: registrations.map((registration) => ({
        id: registration.id,
        code: registration.code,
        state: registration.state,
        createdAt: registration.createdAt,
        expiresAt: registration.expiresAt,
        expired: registration.expiresAt <= command.context.now,
      })),
    }
  }

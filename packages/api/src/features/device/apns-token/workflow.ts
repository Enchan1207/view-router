import type { APNsToken, Device } from '@view-router/domain/device'
import { registerAPNsToken } from '@view-router/domain/device/logic'
import type { Timestamp } from '@view-router/foundation/date'
import { Result } from '@view-router/foundation/result'

// MARK: step types

type Context = {
  now: Timestamp
  device: Device
}

export type RegisterAPNsTokenCommand = {
  input: {
    token: APNsToken
  }
  context: Context
}

type APNsTokenApplied = {
  input: {
    device: Device
  }
  context: Context
}

export type APNsTokenRegisteredEvent = {
  device: Device
}

// MARK: effects

type Effects = {
  saveAPNsToken: (device: Device) => Promise<Device>
}

// MARK: definitions

const applyAPNsToken = (
  command: RegisterAPNsTokenCommand,
): APNsTokenApplied => ({
  input: {
    device: registerAPNsToken(command.context.now)(
      command.context.device,
      command.input.token,
    ),
  },
  context: command.context,
})

const persistDevice =
  (effects: Effects) =>
  async (command: APNsTokenApplied): Promise<APNsTokenApplied> => ({
    input: {
      device: await effects.saveAPNsToken(command.input.device),
    },
    context: command.context,
  })

const createEvent = (command: APNsTokenApplied): APNsTokenRegisteredEvent => ({
  device: command.input.device,
})

export const createRegisterAPNsTokenWorkflow =
  (effects: Effects) =>
  (
    command: RegisterAPNsTokenCommand,
  ): Result.ResultAsync<APNsTokenRegisteredEvent, never> =>
    Result.pipe(
      Result.succeed(command),
      Result.map(applyAPNsToken),
      Result.andThenPromise(persistDevice(effects)),
      Result.map(createEvent),
    )

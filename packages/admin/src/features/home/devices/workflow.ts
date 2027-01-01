import { Result } from '@view-router/foundation/result'

// MARK: step types

type DevicesSummarized = {
  input: {
    totalCount: number
    unsubscribedCount: number
  }
}

export type DevicesSummarizedEvent = {
  totalCount: number
  unsubscribedCount: number
}

// MARK: effects

type Effects = {
  summarizeDevices: () => Promise<{
    totalCount: number
    unsubscribedCount: number
  }>
}

// MARK: definitions

const summarizeDevices =
  (effects: Effects) => async (): Promise<DevicesSummarized> => ({
    input: await effects.summarizeDevices(),
  })

const createEvent = (command: DevicesSummarized): DevicesSummarizedEvent => ({
  totalCount: command.input.totalCount,
  unsubscribedCount: command.input.unsubscribedCount,
})

export const createSummarizeDevicesWorkflow =
  (effects: Effects) => (): Result.ResultAsync<DevicesSummarizedEvent, never> =>
    Result.pipe(
      Result.succeed(undefined),
      Result.andThenPromise(summarizeDevices(effects)),
      Result.map(createEvent),
    )

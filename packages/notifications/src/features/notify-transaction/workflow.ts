import type { SubscribedDevice } from '@view-router/domain/device'
import type { TransactionId } from '@view-router/domain/transaction'
import { Result } from '@view-router/foundation/result'

export type NotifyTransactionCommand = {
  input: {
    transactionId: TransactionId
  }
}

export type TransactionNotifiedEvent = {
  transactionId: TransactionId
  sent: number
  failed: number
  retryRequired: boolean
}

type Effects = {
  listAllSubscribedDevice: () => Promise<SubscribedDevice[]>
  sendPushNotification: (props: {
    transactionId: TransactionId
    destinations: SubscribedDevice[]
  }) => Promise<{ sent: number; failed: number; retryRequired: boolean }>
}

type DestinationsResolved = {
  input: { transactionId: TransactionId; destinations: SubscribedDevice[] }
}

const resolveDestinations =
  (effects: Effects) =>
  async (command: NotifyTransactionCommand): Promise<DestinationsResolved> => ({
    input: {
      transactionId: command.input.transactionId,
      destinations: await effects.listAllSubscribedDevice(),
    },
  })

const sendNotifications =
  (effects: Effects) =>
  async (command: DestinationsResolved): Promise<TransactionNotifiedEvent> => ({
    transactionId: command.input.transactionId,
    ...(await effects.sendPushNotification(command.input)),
  })

export const createNotifyTransactionWorkflow =
  (effects: Effects) =>
  (
    command: NotifyTransactionCommand,
  ): Result.ResultAsync<TransactionNotifiedEvent, never> =>
    Result.pipe(
      Result.succeed(command),
      Result.andThenPromise(resolveDestinations(effects)),
      Result.andThenPromise(sendNotifications(effects)),
    )

import OSLog
import UserNotifications
import ViewRouterCore

final class NotificationService: UNNotificationServiceExtension {
  private let handler = NotificationHandler { content in
    let subsystem = "me.enchan.view-router-client.notification-service"
    let baseURL = ClientConfiguration.apiBaseURL
    let credentialStore = KeychainCredentialStore(
      service: baseURL.absoluteString,
      accessGroup: ClientConfiguration.credentialAccessGroup,
      logger: Logger(subsystem: subsystem, category: "credential")
    )
    let api = APIClient(
      baseURL: baseURL,
      logger: Logger(subsystem: subsystem, category: "api")
    )
    let deviceAPI = DeviceAPIClient(
      api: api,
      credential: {
        guard let token = try await credentialStore.load() else {
          throw DeviceAPIError.missingCredentials
        }
        return token
      },
      onUnauthorized: { _ in }
    )
    let transactionStore = APITransactionStore(api: deviceAPI)
    let notificationBuilder = TransactionNotificationBuilder(store: transactionStore)
    return try await notificationBuilder.build(content: content)
  }

  override func didReceive(
    _ request: UNNotificationRequest,
    withContentHandler contentHandler: @escaping (UNNotificationContent) -> Void
  ) {
    handler.receive(content: request.content, completion: contentHandler)
  }

  override func serviceExtensionTimeWillExpire() {
    handler.expire()
  }
}

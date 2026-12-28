import OSLog
import ViewRouterCore

@MainActor
struct NotificationTransactionProvider {
  private let store: any TransactionStore

  init(store: any TransactionStore) {
    self.store = store
  }

  init() {
    let subsystem = "me.enchan.view-router-client.notification-service"
    let baseURL = ClientConfiguration.apiBaseURL
    let credentials = KeychainCredentialStore(
      service: baseURL.absoluteString,
      accessGroup: ClientConfiguration.credentialAccessGroup,
      logger: Logger(subsystem: subsystem, category: "credential")
    )
    let api = APIClient(baseURL: baseURL, logger: Logger(subsystem: subsystem, category: "api"))
    let deviceAPI = DeviceAPIClient(
      api: api,
      credential: {
        guard let token = try await credentials.load() else {
          throw DeviceAPIError.missingCredentials
        }
        return token
      },
      onUnauthorized: { _ in }
    )
    store = APITransactionStore(api: deviceAPI)
  }

  func get(id: String) async throws -> Transaction {
    try await store.get(id: id)
  }
}

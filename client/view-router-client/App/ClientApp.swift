import Foundation
import OSLog
import SwiftUI

@main
struct ClientApp: App {
  private let registrationStore: any RegistrationStore
  private let registrationLogger: Logger
  private let transactionStore: any TransactionStore
  @State private var session: SessionModel

  init() {
    let baseURL = URL(string: "https://api.view-router.enchan.me")!
    let subsystem = Bundle.main.bundleIdentifier ?? "me.enchan.view-router-client"
    let credentialStore = KeychainCredentialStore(
      service: baseURL.absoluteString,
      logger: Logger(subsystem: subsystem, category: "credential")
    )
    let api = APIClient(
      baseURL: baseURL,
      credentialStore: credentialStore,
      logger: Logger(subsystem: subsystem, category: "api")
    )
    let deviceStore = APIDeviceStore(api: api)

    registrationStore = APIRegistrationStore(api: api)
    transactionStore = APITransactionStore(api: api)
    registrationLogger = Logger(subsystem: subsystem, category: "registration")
    _session = State(
      initialValue: SessionModel(
        credentialStore: credentialStore,
        deviceStore: deviceStore,
        logger: Logger(subsystem: subsystem, category: "session")
      ))
  }

  var body: some Scene {
    WindowGroup {
      RootView(
        registrationStore: registrationStore,
        registrationLogger: registrationLogger,
        transactionStore: transactionStore
      )
      .environment(session)
    }
  }
}

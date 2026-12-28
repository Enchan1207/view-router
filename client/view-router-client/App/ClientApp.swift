import Foundation
import OSLog
import SwiftUI
import ViewRouterCore

@main
struct ClientApp: App {
  @UIApplicationDelegateAdaptor(AppDelegate.self) private var appDelegate
  private let deviceStore: any DeviceStore
  private let registrationStore: any RegistrationStore
  private let registrationLogger: Logger
  private let transactionStore: any TransactionStore
  @State private var session: SessionModel

  init() {
    let baseURL = ClientConfiguration.apiBaseURL
    let subsystem = Bundle.main.bundleIdentifier ?? "me.enchan.view-router-client"
    let credentialStore = KeychainCredentialStore(
      service: baseURL.absoluteString,
      accessGroup: ClientConfiguration.credentialAccessGroup,
      logger: Logger(subsystem: subsystem, category: "credential")
    )
    let api = APIClient(
      baseURL: baseURL,
      logger: Logger(subsystem: subsystem, category: "api")
    )
    let deviceSession = DeviceSession(
      credentialStore: credentialStore,
      logger: Logger(subsystem: subsystem, category: "session")
    )
    let deviceAPI = DeviceAPIClient(
      api: api,
      credential: deviceSession.credential,
      onUnauthorized: deviceSession.invalidate
    )
    let deviceStore = APIDeviceStore(api: deviceAPI)
    self.deviceStore = deviceStore

    registrationStore = APIRegistrationStore(api: api)
    transactionStore = APITransactionStore(api: deviceAPI)
    registrationLogger = Logger(subsystem: subsystem, category: "registration")
    _session = State(
      initialValue: SessionModel(
        session: deviceSession,
        deviceStore: deviceStore,
        logger: Logger(subsystem: subsystem, category: "session")
      ))
  }

  var body: some Scene {
    WindowGroup {
      RootView(
        registrationStore: registrationStore,
        registrationLogger: registrationLogger,
        transactionStore: transactionStore,
        deviceStore: deviceStore,
        pushNotificationService: appDelegate.pushNotificationService
      )
      .environment(session)
    }
  }
}

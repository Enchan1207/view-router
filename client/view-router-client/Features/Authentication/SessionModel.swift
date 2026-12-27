import OSLog
import Observation

@MainActor
@Observable
final class SessionModel {
  private(set) var state: SessionState = .checking

  private let credentialStore: any CredentialStore
  private let deviceStore: any DeviceStore
  private let logger: Logger
  private var isRestoring = false

  init(
    credentialStore: any CredentialStore,
    deviceStore: any DeviceStore,
    logger: Logger
  ) {
    self.credentialStore = credentialStore
    self.deviceStore = deviceStore
    self.logger = logger
  }

  func restore() async {
    guard !isRestoring else { return }
    isRestoring = true
    defer { isRestoring = false }

    state = .checking
    logger.debug("Restoring device session")

    do {
      guard let accessToken = try await credentialStore.load() else {
        state = .unregistered
        logger.debug("No saved device credentials")
        return
      }

      do {
        let device = try await deviceStore.get(accessToken: accessToken)
        state = .registered(device)
        logger.notice("Device session restored")
      } catch DeviceStoreError.unauthorized {
        // 認証が拒否された場合に限り、保存済みのトークンを破棄する
        logger.notice("Device authentication rejected; removing credentials")
        try await credentialStore.delete()
        state = .unregistered
      }
    } catch {
      state = .unavailable
      logger.notice("Device session unavailable")
    }
  }

  func establish(credentials: DeviceCredentials) async throws {
    try await credentialStore.save(accessToken: credentials.accessToken)
    logger.notice("Device credentials saved")
    await restore()
  }
}
